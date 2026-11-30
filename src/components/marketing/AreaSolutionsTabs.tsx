"use client";

import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";

const areas = [
  { name: "Diretoria", question: "A empresa está melhorando resultado ou apenas aumentando volume?", metrics: ["Visão executiva", "Resultado", "Caixa", "Margem", "Metas", "Riscos", "Projeções"] },
  { name: "Comercial", question: "Onde estão as melhores oportunidades de receita e margem?", metrics: ["Faturamento", "Carteira", "Metas", "Margem", "Vendedores", "Clientes", "Produtos", "Regiões"] },
  { name: "Financeiro", question: "Quais movimentos pressionam caixa e resultado?", metrics: ["Fluxo de caixa", "Pagar e receber", "Inadimplência", "DRE", "Orçado x realizado", "Despesas"] },
  { name: "Estoque e Logística", question: "O capital está disponível no produto e lugar certos?", metrics: ["Giro", "Cobertura", "Ruptura", "Excesso", "Validade", "Lotes", "Fretes", "Entregas"] },
  { name: "Compras", question: "O que comprar, quando e com qual fornecedor?", metrics: ["Evolução de preços", "Fornecedores", "Prazos", "Pedidos", "Estoque projetado", "Saving"] },
  { name: "RH", question: "Quais sinais de pessoas afetam custo e operação?", metrics: ["Headcount", "Turnover", "Absenteísmo", "Horas extras", "Unidades", "Custos com pessoal"] },
  { name: "TI", question: "Onde custo, risco ou capacidade exigem ação?", metrics: ["Disponibilidade", "Chamados", "Custos", "Ativos", "Licenças", "Segurança", "Backups", "Cloud"] },
];

const chartHeights = [38, 54, 47, 68, 61, 76, 71, 88, 82, 95];

export function AreaSolutionsTabs() {
  const [activeIndex, setActiveIndex] = useState(0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const active = areas[activeIndex];

  function selectAndFocus(index: number) {
    const next = (index + areas.length) % areas.length;
    setActiveIndex(next);
    refs.current[next]?.focus();
  }

  return (
    <div className="mt-8 min-w-0">
      <div className="flex flex-wrap gap-2 pb-4" role="tablist" aria-label="Soluções por área">
        {areas.map((area, index) => (
          <button
            className={`min-h-11 cursor-pointer rounded-md border px-3 py-2 text-sm font-semibold transition ${activeIndex === index ? "border-navy bg-navy text-white" : "border-line bg-white text-ink hover:border-blue-600"}`}
            id={`area-tab-${index}`}
            key={area.name}
            role="tab"
            aria-selected={activeIndex === index}
            aria-controls="area-panel"
            tabIndex={activeIndex === index ? 0 : -1}
            ref={(element) => { refs.current[index] = element; }}
            onClick={() => setActiveIndex(index)}
            onKeyDown={(event) => {
              if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              if (event.key === "ArrowRight") selectAndFocus(activeIndex + 1);
              if (event.key === "ArrowLeft") selectAndFocus(activeIndex - 1);
              if (event.key === "Home") selectAndFocus(0);
              if (event.key === "End") selectAndFocus(areas.length - 1);
            }}
          >{area.name}</button>
        ))}
      </div>

      <div className="grid overflow-hidden rounded-lg border border-line bg-white md:min-h-[360px] lg:grid-cols-[0.78fr_1.22fr]" id="area-panel" role="tabpanel" aria-labelledby={`area-tab-${activeIndex}`} tabIndex={0}>
        <div className="flex flex-col justify-between bg-navy p-5 text-white sm:p-8">
          <div>
            <p className="text-xs font-semibold uppercase text-signal">{active.name}</p>
            <h3 className="mt-4 text-2xl font-semibold leading-tight sm:text-3xl">{active.question}</h3>
          </div>
          <ul className="mt-8 flex flex-wrap gap-2">
            {active.metrics.map((metric) => <li className="rounded-md border border-white/30 px-2.5 py-2 text-xs text-neutral-100" key={metric}>{metric}</li>)}
          </ul>
        </div>
        <div className="min-w-0 p-4 sm:p-7">
          <div className="px-1 py-2">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
              <div><p className="text-xs font-semibold uppercase text-blue-600">Dados demonstrativos</p><p className="mt-1 font-semibold text-black">Painel de {active.name}</p></div>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"><CheckCircle2 aria-hidden className="h-4 w-4" />Atualização controlada</span>
            </div>
            <div className="grid gap-4 py-5 sm:grid-cols-[1.25fr_0.75fr]">
              <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                <p className="text-xs font-semibold uppercase text-neutral-500">Evolução do período</p>
                <div aria-hidden className="mt-6 flex h-32 items-end gap-1.5 border-b border-l border-neutral-400 px-2 sm:h-40">
                  {chartHeights.map((height, index) => <span className={`data-rise w-full ${index > 6 ? "bg-blue-600" : "bg-neutral-300"}`} key={`${activeIndex}-${height}-${index}`} style={{ height: `${height}%`, animationDelay: `${index * 35}ms` }} />)}
                </div>
              </div>
              <div className="flex flex-col rounded-lg border border-amber-200 bg-amber-50 p-4">
                <AlertCircle aria-hidden className="h-5 w-5 text-amber-700" />
                <p className="mt-7 text-xs font-semibold uppercase text-amber-700">Ponto de atenção</p>
                <p className="mt-3 text-sm font-semibold leading-6 text-neutral-900">Um desvio relevante foi priorizado para análise da gestão.</p>
                <p className="mt-auto pt-6 text-xs leading-5 text-neutral-600">Exemplo demonstrativo, sem dados de cliente.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
