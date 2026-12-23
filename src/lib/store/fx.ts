import { catalogStore, HOUR } from "@/lib/store/persistent";

/**
 * Cotação do dólar para os preços da nuvem (a Ingram Cloud devolve tudo em USD).
 * Usa o PTAX de venda mais recente do Banco Central (API pública Olinda), guardado em disco por 6 horas.
 * STORE_FX_SPREAD_PERCENT (opcional) soma uma folga ao câmbio; STORE_USD_BRL (opcional) é a
 * cotação de reserva, usada só se o Banco Central não responder.
 */

// O Banco Central recusa (403) pedidos sem um User-Agent de navegador.
const headers = { Accept: "application/json", "User-Agent": "Mozilla/5.0 (compatible; LojaCreativity/1.0)" };

export type UsdRate = { rate: number; ptax: number; date: string; source: "ptax" | "reserva" };

const mmddyyyy = (date: Date) => `${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}-${date.getUTCFullYear()}`;

function spread() {
  const value = Number(String(process.env.STORE_FX_SPREAD_PERCENT ?? "").replace(",", "."));
  return Number.isFinite(value) && value >= 0 && value <= 20 ? value : 0;
}

async function fetchPtax(): Promise<{ ptax: number; date: string } | null> {
  const end = new Date();
  const start = new Date(end.getTime() - 10 * 86_400_000);
  const url = "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)"
    + `?@dataInicial='${mmddyyyy(start)}'&@dataFinalCotacao='${mmddyyyy(end)}'&$format=json&$select=cotacaoVenda,dataHoraCotacao`;
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10_000), headers });
  if (!response.ok) throw new Error(`Olinda ${response.status}`);
  const body = (await response.json()) as { value?: { cotacaoVenda?: number; dataHoraCotacao?: string }[] };
  const latest = (body.value ?? []).filter((entry) => typeof entry.cotacaoVenda === "number" && entry.cotacaoVenda > 0).sort((a, b) => String(b.dataHoraCotacao).localeCompare(String(a.dataHoraCotacao)))[0];
  return latest ? { ptax: latest.cotacaoVenda!, date: String(latest.dataHoraCotacao).slice(0, 10) } : null;
}

/** Reserva: série 1 do SGS do Banco Central (dólar, venda, PTAX), com data dd/mm/aaaa. */
async function fetchSgs(): Promise<{ ptax: number; date: string } | null> {
  const response = await fetch("https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados/ultimos/1?formato=json", { cache: "no-store", signal: AbortSignal.timeout(10_000), headers });
  if (!response.ok) throw new Error(`SGS ${response.status}`);
  const [latest] = (await response.json()) as { data?: string; valor?: string }[];
  const ptax = Number(latest?.valor);
  const [day, month, year] = String(latest?.data ?? "").split("/");
  return ptax > 0 ? { ptax, date: year ? `${year}-${month}-${day}` : "" } : null;
}

/**
 * Reserva 2: BrasilAPI, que republica os boletins PTAX do Banco Central. Usada porque o Banco Central
 * recusa conexões de alguns servidores fora do Brasil, como o da hospedagem.
 */
async function fetchBrasilApi(): Promise<{ ptax: number; date: string } | null> {
  // A BrasilAPI não aceita a data de hoje (400), então começa por ontem; fim de semana devolve o último dia útil.
  for (let back = 1; back < 8; back += 1) {
    const day = new Date(Date.now() - back * 86_400_000 - 3 * 3600_000).toISOString().slice(0, 10);
    const response = await fetch(`https://brasilapi.com.br/api/cambio/v1/cotacao/USD/${day}`, { cache: "no-store", signal: AbortSignal.timeout(10_000), headers });
    if (response.status === 404 || response.status === 400) continue;
    if (!response.ok) throw new Error(`BrasilAPI ${response.status}`);
    const body = (await response.json()) as { cotacoes?: { cotacao_venda?: number; tipo_boletim?: string; data_hora_cotacao?: string }[] };
    const quotes = (body.cotacoes ?? []).filter((quote) => typeof quote.cotacao_venda === "number" && quote.cotacao_venda > 0);
    // O boletim de fechamento é o PTAX do dia; antes dele, vale o último boletim intermediário.
    const closing = quotes.find((quote) => quote.tipo_boletim?.toUpperCase().includes("FECHAMENTO")) ?? quotes.at(-1);
    if (closing) return { ptax: closing.cotacao_venda!, date: closing.data_hora_cotacao?.slice(0, 10) || day };
  }
  return null;
}

export let lastFxError = "";

export function getUsdRate(): Promise<UsdRate | null> {
  const load = async (): Promise<UsdRate | null> => {
    const withSpread = (base: number) => Math.round(base * (1 + spread() / 100) * 10_000) / 10_000;
    const errors: string[] = [];
    for (const [name, load] of [["olinda", fetchPtax], ["sgs", fetchSgs], ["brasilapi", fetchBrasilApi]] as const) {
      try {
        const ptax = await load();
        if (ptax) {
          lastFxError = errors.join("; ");
          return { rate: withSpread(ptax.ptax), ptax: ptax.ptax, date: ptax.date, source: "ptax" };
        }
        errors.push(`${name}: sem cotação`);
      } catch (error) {
        errors.push(`${name}: ${String((error as Error)?.cause ?? error).slice(0, 120)}`);
      }
    }
    lastFxError = errors.join("; ");
    console.error("[loja] PTAX", lastFxError);
    const reserve = Number(String(process.env.STORE_USD_BRL ?? "").replace(",", "."));
    return reserve > 0 ? { rate: withSpread(reserve), ptax: reserve, date: "", source: "reserva" } : null;
  };
  // Sem prazo extra: passou de 6 horas, espera a cotação nova. A cotação de reserva não é guardada.
  return catalogStore.get(`dolar ${spread()}`, { freshMs: 6 * HOUR, load, keep: (result) => result?.source === "ptax" });
}
