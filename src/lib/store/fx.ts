/**
 * Cotação do dólar para os preços da nuvem (a Ingram Cloud devolve tudo em USD).
 * Usa o PTAX de venda mais recente do Banco Central (API pública Olinda), guardado por 6 horas.
 * STORE_FX_SPREAD_PERCENT (opcional) soma uma folga ao câmbio; STORE_USD_BRL (opcional) é a
 * cotação de reserva, usada só se o Banco Central não responder.
 */

const CACHE_MS = 6 * 3600_000;
let cache: { at: number; value: Promise<UsdRate | null> } | undefined;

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
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10_000), headers: { Accept: "application/json" } });
  if (!response.ok) return null;
  const body = (await response.json()) as { value?: { cotacaoVenda?: number; dataHoraCotacao?: string }[] };
  const latest = (body.value ?? []).filter((entry) => typeof entry.cotacaoVenda === "number" && entry.cotacaoVenda > 0).sort((a, b) => String(b.dataHoraCotacao).localeCompare(String(a.dataHoraCotacao)))[0];
  return latest ? { ptax: latest.cotacaoVenda!, date: String(latest.dataHoraCotacao).slice(0, 10) } : null;
}

export function getUsdRate(): Promise<UsdRate | null> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  const value = (async (): Promise<UsdRate | null> => {
    const withSpread = (base: number) => Math.round(base * (1 + spread() / 100) * 10_000) / 10_000;
    try {
      const ptax = await fetchPtax();
      if (ptax) return { rate: withSpread(ptax.ptax), ptax: ptax.ptax, date: ptax.date, source: "ptax" };
    } catch (error) {
      console.error("[loja] PTAX", error);
    }
    const reserve = Number(String(process.env.STORE_USD_BRL ?? "").replace(",", "."));
    return reserve > 0 ? { rate: withSpread(reserve), ptax: reserve, date: "", source: "reserva" } : null;
  })();
  cache = { at: Date.now(), value };
  value.then((result) => { if (!result) cache = undefined; });
  return value;
}
