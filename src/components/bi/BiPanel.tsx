"use client";

import { useId, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Lightbulb } from "lucide-react";
import { MonthlyChart } from "@/components/bi/MonthlyChart";
import { branches, buildPanel, periods, updatedAt } from "@/data/bi-panels";
import type { PanelBars, PanelCell, PanelKey, PanelKpi, PanelTable, Period, Tone } from "@/data/bi-panels";

const toneClasses: Record<Tone, string> = {
  ok: "bg-emerald-50 text-emerald-800",
  atencao: "bg-amber-50 text-amber-800",
  critico: "bg-rose-50 text-rose-800",
};
const dotClasses: Record<Tone, string> = { ok: "bg-emerald-600", atencao: "bg-amber-500", critico: "bg-rose-600" };

export function BiPanel({ panelKey, title, question }: { panelKey: PanelKey; title: string; question?: string }) {
  const [months, setMonths] = useState<Period>(12);
  const [branch, setBranch] = useState<number | null>(null);
  const branchId = useId();
  const panel = useMemo(() => buildPanel(panelKey, { months, branch }), [panelKey, months, branch]);

  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-line bg-white text-ink">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3 bg-navy px-4 py-5 text-white sm:px-6">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-signal">Painel: {title}</p>
          {question && <h3 className="mt-1.5 max-w-2xl text-lg font-semibold leading-snug sm:text-xl">{question}</h3>}
        </div>
        <p className="rounded-md border border-white/35 px-2.5 py-1 text-xs font-semibold">Dados fictícios</p>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line px-4 py-3 sm:px-6">
        <div className="flex rounded-md border border-line" role="group" aria-label="Período">
          {periods.map((option) => (
            <button
              className={`min-h-11 cursor-pointer px-3 text-sm font-semibold first:rounded-l-[5px] last:rounded-r-[5px] ${months === option ? "bg-blue-100 text-blue-800" : "bg-white text-neutral-600 hover:bg-mist"}`}
              aria-pressed={months === option}
              key={option}
              type="button"
              onClick={() => setMonths(option)}
            >{option} meses</button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-sm">
          <label className="font-medium text-neutral-600" htmlFor={branchId}>Filial</label>
          <select
            className="min-h-11 cursor-pointer rounded-md border border-line bg-white px-3 font-semibold"
            id={branchId}
            value={branch ?? ""}
            onChange={(event) => setBranch(event.target.value === "" ? null : Number(event.target.value))}
          >
            <option value="">Todas</option>
            {branches.map((name, index) => <option key={name} value={index}>{name}</option>)}
          </select>
        </div>
        <p className="text-xs text-neutral-600 lg:ml-auto">{panel.labels[0]} a {panel.labels[panel.labels.length - 1]} · Atualizado em {updatedAt}</p>
      </div>

      <div className="grid gap-px bg-line">
        <dl className="grid grid-cols-2 gap-px lg:grid-cols-4">
          {panel.kpis.map((kpi) => <KpiTile key={kpi.label} kpi={kpi} />)}
        </dl>
        <div className="grid gap-px lg:grid-cols-[1.6fr_1fr]">
          <MonthlyChart chart={panel.chart} key={`${panelKey}-${months}`} labels={panel.labels} />
          <Bars bars={panel.bars} />
        </div>
        <DetailTable table={panel.table} />
        <p className="flex gap-3 bg-mist px-4 py-4 text-sm leading-6 sm:px-6" aria-live="polite">
          <Lightbulb aria-hidden className="mt-0.5 shrink-0 text-blue-700" size={18} />
          <span><strong className="font-semibold">Leitura do período:</strong> {panel.insight}</span>
        </p>
      </div>
    </div>
  );
}

function KpiTile({ kpi }: { kpi: PanelKpi }) {
  const { delta } = kpi;
  const color = delta?.good === undefined ? "text-neutral-700" : delta.good ? "text-emerald-700" : "text-rose-700";
  const DeltaIcon = delta?.text.startsWith("-") ? ArrowDownRight : ArrowUpRight;
  return (
    <div className="flex min-w-0 flex-col bg-white px-4 py-4 sm:px-6 sm:py-5">
      <dt className="text-sm text-neutral-600">{kpi.label}</dt>
      <dd className="mt-1 flex flex-1 flex-col">
        <span className="flex items-end justify-between gap-3">
          <span className="whitespace-nowrap text-xl font-semibold leading-tight sm:text-2xl">{kpi.value}</span>
          {kpi.spark.length > 2 && <Sparkline values={kpi.spark} />}
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs text-neutral-600">
          {delta && (
            <span className={`inline-flex items-center gap-0.5 font-semibold ${color}`}>
              {/[1-9]/.test(delta.text) && <DeltaIcon aria-hidden size={14} />}{delta.text}
            </span>
          )}
          <span>{kpi.note}</span>
        </span>
      </dd>
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const min = Math.min(...values);
  const spread = Math.max(...values) - min || 1;
  const points = values.map((value, i) => `${((i / (values.length - 1)) * 68 + 2).toFixed(1)},${(22 - ((value - min) / spread) * 20).toFixed(1)}`);
  const [x, y] = points[points.length - 1].split(",");
  return (
    <svg aria-hidden className="mb-1 hidden h-6 w-[4.75rem] shrink-0 sm:block" viewBox="0 0 76 24">
      <polyline fill="none" points={points.join(" ")} stroke="#a9bccb" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      <circle cx={x} cy={y} fill="#0566ad" r="2.5" />
    </svg>
  );
}

const barColors = { main: "bg-[#0566ad]", minus: "bg-[#7fa3bf]", warn: "bg-[#d97706]" };

function Bars({ bars }: { bars: PanelBars }) {
  const scale = Math.max(...bars.rows.map((row) => Math.max((row.offset ?? 0) + row.value, row.target ?? 0)));
  const width = (value: number) => `${((value / scale) * 100).toFixed(2)}%`;
  return (
    <section className="min-w-0 bg-white p-4 sm:p-6">
      <h4 className="font-semibold">{bars.title}</h4>
      <p className="mt-0.5 text-sm text-neutral-600">{bars.subtitle}</p>
      <ul className="mt-5 grid gap-4">
        {bars.rows.map((row) => (
          <li key={row.label}>
            <p className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0">{row.label}</span>
              <span className="shrink-0 font-semibold tabular-nums">{row.text}</span>
            </p>
            <div aria-hidden className="relative mt-1.5 h-3 rounded-r bg-mist">
              <div className={`absolute inset-y-0 min-w-0.5 rounded-r ${barColors[row.tone ?? "main"]}`} style={{ left: width(row.offset ?? 0), width: width(row.value) }} />
              {row.target !== undefined && <span className="absolute -inset-y-1 w-0.5 -translate-x-full bg-ink" style={{ left: width(row.target) }} />}
            </div>
          </li>
        ))}
      </ul>
      {bars.rows.some((row) => row.tone === "warn") && (
        <p className="mt-4 flex items-center gap-2 text-xs text-neutral-600"><span aria-hidden className={`size-2.5 rounded-sm ${barColors.warn}`} />Pede atenção</p>
      )}
    </section>
  );
}

function Cell({ cell }: { cell: PanelCell }) {
  if (typeof cell === "string") return cell;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold ${toneClasses[cell.tone]}`}>
      <span aria-hidden className={`size-1.5 rounded-full ${dotClasses[cell.tone]}`} />{cell.text}
    </span>
  );
}

function DetailTable({ table }: { table: PanelTable }) {
  const last = table.columns.length - 1;
  return (
    <section className="min-w-0 bg-white p-4 sm:p-6">
      <h4 className="font-semibold">{table.title}</h4>
      <p className="mt-0.5 text-sm text-neutral-600">{table.subtitle}</p>
      <div className="relative mt-3 overflow-x-auto" role="region" aria-label={table.title} tabIndex={0}>
        <table className="w-full min-w-max text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs text-neutral-600">
              {table.columns.map((column, i) => <th className={`py-2 pr-6 font-semibold last:pr-0 ${column.numeric ? "text-right" : ""} ${i === last ? "max-sm:hidden" : ""}`} key={column.label} scope="col">{column.label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {table.rows.map((row) => (
              <tr key={String(row[0])}>
                {row.map((cell, i) => i === 0
                  // No celular a situação vem junto do nome, para não ficar escondida na rolagem lateral.
                  ? <th className="py-2.5 pr-6 font-medium" key={i} scope="row"><Cell cell={cell} />{typeof row[last] !== "string" && <span className="mt-1 block sm:hidden"><Cell cell={row[last]} /></span>}</th>
                  : <td className={`py-2.5 pr-6 last:pr-0 ${table.columns[i].numeric ? "text-right tabular-nums" : ""} ${typeof cell === "string" ? "" : "max-sm:hidden"}`} key={i}><Cell cell={cell} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
