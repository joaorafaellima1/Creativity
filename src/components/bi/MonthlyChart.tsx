"use client";

import { useState } from "react";
import type { PanelChart, PanelSeries } from "@/data/bi-panels";

const colors: Record<PanelSeries["color"], string> = { main: "#0566ad", second: "#f47230", third: "#00a8a3", muted: "#a9bccb" };

/** Escala com marcas redondas (1, 2, 2,5 ou 5 vezes potência de dez). */
function scaleFor(values: number[], fromZero: boolean) {
  const max = Math.max(...values);
  const min = fromZero ? 0 : Math.min(...values);
  const rough = (max - min || Math.abs(max) || 1) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((size) => size >= rough) ?? 10 * power;
  const low = Math.floor(min / step + 1e-9) * step;
  const count = Math.max(1, Math.ceil((max - low) / step - 1e-9));
  return { low, high: low + count * step, ticks: Array.from({ length: count + 1 }, (_, i) => low + i * step) };
}

/** Rótulo do eixo sem casas decimais à toa: "R$ 6 mi" em vez de "R$ 6,00 mi". */
const axisLabel = (text: string) => text.replace(/,(\d*?)0+(?=\D|$)/, (_, digits: string) => (digits ? `,${digits}` : ""));

export function MonthlyChart({ chart, labels }: { chart: PanelChart; labels: string[] }) {
  const [active, setActive] = useState<number | null>(null);
  const { series, targets, reference, format } = chart;
  const { low, high, ticks } = scaleFor(
    [...series.flatMap((item) => item.values), ...(targets?.values ?? []), ...(reference ? [reference.value] : [])], chart.fromZero);
  const height = (value: number) => ((value - low) / (high - low)) * 100;
  const axis = (tick: number) => (tick === 0 ? "0" : axisLabel(format(tick)));
  const center = (index: number) => ((index + 0.5) / labels.length) * 100;
  const columns = [...series.map((item) => ({ name: item.name, values: item.values })), ...(targets ? [targets] : [])];

  function move(event: React.KeyboardEvent) {
    if (event.key === "Escape") return setActive(null);
    if (!["ArrowRight", "ArrowLeft"].includes(event.key)) return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    setActive((current) => (current === null ? (step > 0 ? 0 : labels.length - 1) : Math.min(labels.length - 1, Math.max(0, current + step))));
  }

  return (
    <section className="min-w-0 bg-white p-4 sm:p-6">
      <h4 className="font-semibold">{chart.title}</h4>
      <p className="mt-0.5 text-sm text-neutral-600">{chart.subtitle}</p>
      {(columns.length > 1 || reference) && (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-700">
          {series.map((item) => (
            <li className="flex items-center gap-2" key={item.name}>
              <span aria-hidden className={chart.kind === "lines" ? "h-0.5 w-4" : "size-2.5 rounded-sm"} style={{ background: colors[item.color] }} />{item.name}
            </li>
          ))}
          {targets && <li className="flex items-center gap-2"><span aria-hidden className="h-0.5 w-4 bg-ink" />{targets.name}</li>}
          {reference && <li className="flex items-center gap-2"><span aria-hidden className="w-4 border-t-2 border-dashed border-neutral-500" />{reference.name}</li>}
        </ul>
      )}

      <div className="mt-5 flex">
        <div aria-hidden className="grid shrink-0 text-right text-xs tabular-nums text-neutral-600">
          {/* Reserva a largura do maior rótulo; as marcas ficam sobre as linhas de grade. */}
          {ticks.map((tick) => <span className="invisible col-start-1 row-start-1 h-0 pr-2" key={tick}>{axis(tick)}</span>)}
          <span className="relative col-start-1 row-start-1 h-52 sm:h-60">
            {ticks.map((tick) => <span className="absolute right-2 translate-y-1/2 whitespace-nowrap leading-none" key={tick} style={{ bottom: `${height(tick)}%` }}>{axis(tick)}</span>)}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div
            className="relative h-52 sm:h-60"
            aria-label={`${chart.title}. Use as setas para percorrer os meses; os valores também estão na tabela abaixo.`}
            role="group"
            tabIndex={0}
            onBlur={() => setActive(null)}
            onKeyDown={move}
            onPointerLeave={() => setActive(null)}
          >
            {ticks.map((tick) => <span aria-hidden className="absolute inset-x-0 h-px bg-line" key={tick} style={{ bottom: `${height(tick)}%` }} />)}
            {active !== null && chart.kind === "columns" && <span aria-hidden className="absolute inset-y-0 bg-mist" style={{ left: `${(active / labels.length) * 100}%`, width: `${100 / labels.length}%` }} />}

            {chart.kind === "columns" ? (
              <div aria-hidden className="absolute inset-0 flex">
                {labels.map((label, i) => (
                  <div className="relative min-w-0 flex-1" key={label}>
                    <div className="mx-auto flex h-full w-3/4 items-end justify-center gap-0.5">
                      {series.map((item) => <span className="min-w-0 max-w-6 flex-1 rounded-t" key={item.name} style={{ height: `${height(item.values[i])}%`, background: colors[item.color] }} />)}
                    </div>
                    {targets && <span className="absolute left-1/2 h-0.5 w-4/5 max-w-9 -translate-x-1/2 bg-ink" style={{ bottom: `${height(targets.values[i])}%` }} />}
                  </div>
                ))}
              </div>
            ) : (
              <>
                <svg aria-hidden className="absolute inset-0 size-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 100 100">
                  {reference && <line stroke="#737373" strokeDasharray="6 4" strokeWidth="1.5" vectorEffect="non-scaling-stroke" x1="0" x2="100" y1={100 - height(reference.value)} y2={100 - height(reference.value)} />}
                  {series.map((item) => (
                    <polyline fill="none" key={item.name} points={item.values.map((value, i) => `${center(i).toFixed(2)},${(100 - height(value)).toFixed(2)}`).join(" ")} stroke={colors[item.color]} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                  ))}
                </svg>
                {active !== null && <span aria-hidden className="absolute inset-y-0 w-px bg-neutral-400" style={{ left: `${center(active)}%` }} />}
                {series.map((item) => {
                  const at = active ?? labels.length - 1;
                  return <span aria-hidden className="absolute size-3 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white" key={item.name} style={{ left: `${center(at)}%`, bottom: `${height(item.values[at])}%`, background: colors[item.color] }} />;
                })}
              </>
            )}

            <div aria-hidden className="absolute inset-0 flex">
              {labels.map((label, i) => <span className="flex-1" key={label} onPointerDown={() => setActive(i)} onPointerEnter={() => setActive(i)} />)}
            </div>

            {active !== null && (
              <div
                className={`pointer-events-none absolute top-0 z-10 w-max ${active < labels.length / 2 ? "max-sm:!left-auto max-sm:right-0" : "max-sm:!right-auto max-sm:left-0"} rounded-md border border-line bg-white px-3 py-2 text-xs shadow-md`}
                role="status"
                style={active < labels.length / 2 ? { left: `calc(${center(active)}% + 0.75rem)` } : { right: `calc(${100 - center(active)}% + 0.75rem)` }}
              >
                <p className="text-neutral-600">{labels[active]}</p>
                {columns.map((column, i) => (
                  <p className="mt-1 flex items-center gap-2" key={column.name}>
                    <span aria-hidden className="h-0.5 w-3" style={{ background: series[i] ? colors[series[i].color] : "#122b40" }} />
                    <strong className="font-semibold">{format(column.values[active])}</strong>
                    <span className="text-neutral-600">{column.name}</span>
                  </p>
                ))}
              </div>
            )}
          </div>
          <div aria-hidden className="mt-2 flex text-xs text-neutral-600">
            {labels.map((label, i) => (
              <span className={`flex-1 text-center whitespace-nowrap ${labels.length > 6 && (labels.length - 1 - i) % 3 ? "max-sm:invisible max-sm:w-0" : ""}`} key={label}>
                <span className="sm:hidden">{label}</span>
                <span className="max-sm:hidden">{labels.length > 6 ? label.slice(0, 3) : label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="inline-flex min-h-8 cursor-pointer items-center font-semibold text-blue-700 hover:underline">Ver em tabela</summary>
        <div className="relative mt-2 overflow-x-auto" role="region" aria-label={`${chart.title}, em tabela`} tabIndex={0}>
          <table className="w-full min-w-max text-left">
            <thead>
              <tr className="border-b border-line text-xs text-neutral-600">
                <th className="py-2 pr-4 font-semibold" scope="col">Mês</th>
                {columns.map((column) => <th className="py-2 pl-4 text-right font-semibold" key={column.name} scope="col">{column.name}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {labels.map((label, i) => (
                <tr key={label}>
                  <th className="py-1.5 pr-4 font-normal" scope="row">{label}</th>
                  {columns.map((column) => <td className="py-1.5 pl-4 text-right tabular-nums" key={column.name}>{format(column.values[i])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
