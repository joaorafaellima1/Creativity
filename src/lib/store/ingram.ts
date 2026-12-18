/**
 * Cliente da Ingram Micro Reseller API v6 (Xvantage).
 * Uso exclusivo no servidor: as credenciais vêm de variáveis de ambiente e nunca vão para o navegador.
 * Documentação: https://developer.ingrammicro.com/reseller
 */

type IngramConfig = {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
  customerNumber: string;
  countryCode: string;
  senderId: string;
};

export type IngramCatalogItem = {
  ingramPartNumber?: string;
  vendorPartNumber?: string;
  vendorName?: string;
  upcCode?: string;
  description?: string;
  extraDescription?: string;
  category?: string;
  subCategory?: string;
  productType?: string;
  type?: string;
  discontinued?: string;
  directShip?: string;
  hasWarranty?: string;
  newProduct?: string;
};

export type IngramSearchResponse = {
  recordsFound?: number;
  pageSize?: number;
  pageNumber?: number;
  catalog?: IngramCatalogItem[];
};

export type IngramPriceAvailability = {
  ingramPartNumber?: string;
  productStatusCode?: string;
  productAuthorized?: boolean;
  returnableProduct?: boolean;
  pricing?: { currencyCode?: string; customerPrice?: number; mapPrice?: number; retailPrice?: number };
  availability?: { available?: boolean; totalAvailability?: number };
};

const HOST = "https://api.ingrammicro.com:443";

export function getIngramConfig(): IngramConfig | null {
  const clientId = process.env.INGRAM_CLIENT_ID?.trim();
  const clientSecret = process.env.INGRAM_CLIENT_SECRET?.trim();
  const customerNumber = process.env.INGRAM_CUSTOMER_NUMBER?.trim();
  if (!clientId || !clientSecret || !customerNumber) return null;
  const sandbox = (process.env.INGRAM_ENVIRONMENT?.trim().toLowerCase() || "sandbox") !== "production";
  return {
    baseUrl: sandbox ? `${HOST}/sandbox` : HOST,
    clientId,
    clientSecret,
    customerNumber,
    countryCode: process.env.INGRAM_COUNTRY_CODE?.trim().toUpperCase() || "BR",
    senderId: process.env.INGRAM_SENDER_ID?.trim() || "Creativity-Loja",
  };
}

let cachedToken: { value: string; expiresAt: number } | undefined;

async function requestToken(config: IngramConfig, method: "GET" | "POST") {
  const params = new URLSearchParams({ grant_type: "client_credentials", client_id: config.clientId, client_secret: config.clientSecret });
  return fetch(method === "GET" ? `${HOST}/oauth/oauth20/token?${params}` : `${HOST}/oauth/oauth20/token`, {
    method,
    headers: { Accept: "application/json", ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body: method === "POST" ? params : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
}

async function getAccessToken(config: IngramConfig) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
  let response = await requestToken(config, "POST");
  if (!response.ok) response = await requestToken(config, "GET");
  if (!response.ok) throw new IngramError(`Falha na autenticação (${response.status})`, response.status, await errorDetail(response));
  const body = (await response.json()) as { access_token?: string; expires_in?: string | number };
  if (!body.access_token) throw new IngramError("A Ingram não devolveu o token de acesso", 502);
  const seconds = Number(body.expires_in) || 3600;
  cachedToken = { value: body.access_token, expiresAt: Date.now() + seconds * 1000 };
  return cachedToken.value;
}

/** Trecho da mensagem de erro da Ingram, sem cabeçalhos nem credenciais, para diagnóstico. */
async function errorDetail(response: Response) {
  try {
    return (await response.text()).replace(/\s+/g, " ").slice(0, 400);
  } catch {
    return "";
  }
}

export class IngramError extends Error {
  constructor(message: string, readonly status: number, readonly detail = "") {
    super(message);
    this.name = "IngramError";
  }
}

async function ingramFetch<T>(config: IngramConfig, path: string, init: RequestInit & { revalidate?: number } = {}): Promise<T> {
  const token = await getAccessToken(config);
  const { revalidate, ...rest } = init;
  const response = await fetch(`${config.baseUrl}${path}`, {
    ...rest,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "IM-CustomerNumber": config.customerNumber,
      "IM-CountryCode": config.countryCode,
      "IM-CorrelationID": crypto.randomUUID().replaceAll("-", "").slice(0, 32),
      "IM-SenderID": config.senderId,
      ...rest.headers,
    },
    signal: AbortSignal.timeout(15_000),
    ...(revalidate ? { next: { revalidate } } : { cache: "no-store" as const }),
  });
  if (response.status === 401) cachedToken = undefined;
  if (!response.ok) throw new IngramError(`A Ingram respondeu ${response.status} em ${path.split("?")[0]}`, response.status, await errorDetail(response));
  if (response.status === 204) return {} as T;
  return (await response.json()) as T;
}

export function searchIngramCatalog(config: IngramConfig, keyword: string, pageNumber: number, pageSize: number, extra: Record<string, string> = {}) {
  const params = new URLSearchParams({ pageNumber: String(pageNumber), pageSize: String(pageSize), ...extra });
  if (keyword) params.set("keyword", keyword);
  return ingramFetch<IngramSearchResponse>(config, `/resellers/v6/catalog?${params}`, { method: "GET", revalidate: 600 });
}

/** shipToState: UF de entrega. A Ingram Brasil calcula o preço conforme o estado (atributo shiptostatebrazil). */
export async function getIngramPriceAndAvailability(config: IngramConfig, partNumbers: string[], shipToState?: string) {
  if (!partNumbers.length) return [];
  const params = new URLSearchParams({ includeAvailability: "true", includePricing: "true", includeProductAttributes: "false" });
  const result = await ingramFetch<IngramPriceAvailability[]>(config, `/resellers/v6/catalog/priceandavailability?${params}`, {
    method: "POST",
    body: JSON.stringify({ products: partNumbers.slice(0, 50).map((ingramPartNumber) => ({
      ingramPartNumber,
      ...(shipToState ? { additionalAttributes: [{ attributeName: "shiptostatebrazil", attributeValue: shipToState }] } : {}),
    })) }),
  });
  return Array.isArray(result) ? result : [];
}

/** Diagnóstico passo a passo da conexão, usado por /api/loja/status. Não expõe credenciais. */
export async function diagnoseIngram() {
  const config = getIngramConfig();
  if (!config) return { configured: false as const };
  const summary = { configured: true as const, environment: config.baseUrl.endsWith("/sandbox") ? "sandbox" : "production", countryCode: config.countryCode };
  const steps: { step: string; ok: boolean; status?: number; detail?: string; info?: string }[] = [];
  const run = async (step: string, task: () => Promise<string | undefined>) => {
    try {
      steps.push({ step, ok: true, info: await task() });
      return true;
    } catch (error) {
      steps.push(error instanceof IngramError ? { step, ok: false, status: error.status, detail: error.detail || error.message } : { step, ok: false, detail: String(error).slice(0, 200) });
      return false;
    }
  };
  cachedToken = undefined;
  if (!(await run("token", async () => { await getAccessToken(config); return undefined; }))) return { ...summary, steps };
  let sku: string | undefined;
  const variants: [string, string, Record<string, string>][] = [
    ["catalogo_notebook", "notebook", {}],
    ["catalogo_sem_filtro", "", {}],
  ];
  for (const [step, keyword, extra] of variants) {
    await run(step, async () => {
      const result = await searchIngramCatalog(config, keyword, 1, 5, extra);
      sku ??= result.catalog?.find((item) => item.ingramPartNumber)?.ingramPartNumber;
      return `${result.recordsFound ?? 0} resultados; exemplo: ${result.catalog?.[0]?.description?.slice(0, 60) ?? "-"}`;
    });
  }
  if (sku) for (const uf of [undefined, "PR", "SP", "AM"]) {
    await run(`preco_estoque_${uf ?? "sem_uf"}`, async () => {
      const [entry] = await getIngramPriceAndAvailability(config, [sku!], uf);
      return entry ? `moeda ${entry.pricing?.currencyCode ?? "?"}, custo ${entry.pricing?.customerPrice ?? "?"}, disponível ${entry.availability?.available ?? "?"}` : "sem retorno";
    });
  }
  return { ...summary, steps };
}
