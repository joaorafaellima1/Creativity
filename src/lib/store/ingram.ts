/**
 * Cliente da Ingram Micro Reseller API v6 (Xvantage).
 * Uso exclusivo no servidor: as credenciais vêm de variáveis de ambiente e nunca vão para o navegador.
 * Documentação: https://developer.ingrammicro.com/reseller
 */

import { catalogStore, HOUR } from "@/lib/store/persistent";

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
  /** "True" quando a Creativity está autorizada a comprar o item. */
  authorizedToPurchase?: string;
  /** Item comparável indicado pela Ingram quando este sai de linha. */
  replacementSku?: string;
  /** O fabricante exige dados do usuário final (comum em licenças e garantias). */
  endUserRequired?: string;
  hasDiscounts?: string;
};

export type IngramSearchResponse = {
  recordsFound?: number;
  pageSize?: number;
  pageNumber?: number;
  catalog?: IngramCatalogItem[];
};

export type IngramWarehouse = {
  location?: string;
  warehouseId?: string;
  quantityAvailable?: number;
  quantityBackordered?: number;
  quantityBackorderedEta?: string;
};

export type IngramQuantityDiscount = { conditionType?: string; currencyCode?: string; quantity?: number; amount?: number };

export type IngramPriceAvailability = {
  ingramPartNumber?: string;
  productStatusCode?: string;
  productStatusMessage?: string;
  productAuthorized?: boolean;
  returnableProduct?: boolean;
  acceptBackOrder?: boolean;
  endUserInfoRequired?: boolean;
  pricing?: { currencyCode?: string; customerPrice?: number; mapPrice?: number; retailPrice?: number; webDiscountsAvailable?: boolean; specialBidPricingAvailable?: boolean };
  availability?: { available?: boolean; totalAvailability?: number; availabilityByWarehouse?: IngramWarehouse[] };
  discounts?: { quantityDiscounts?: IngramQuantityDiscount[]; specialPricing?: { specialPricingDiscount?: number; specialPricingMinQuantity?: number; specialPricingExpirationDate?: string }[] }[];
};

export type IngramQuoteSummary = {
  quoteName?: string;
  quoteNumber?: string;
  revision?: string;
  endUserContact?: string;
  specialBidNumber?: string;
  quoteTotal?: number;
  quoteStatus?: string;
  ingramQuoteDate?: string;
  lastModifiedDate?: string;
  ingramQuoteExpiryDate?: string;
};

export type IngramQuoteDetail = IngramQuoteSummary & {
  currencyCode?: string;
  status?: string;
  specialBidId?: string;
  specialBidExpirationDate?: string;
  endUserInfo?: { contact?: string; companyName?: string; city?: string; state?: string; email?: string };
  products?: {
    lineNumber?: string;
    quantity?: number;
    ingramPartNumber?: string;
    vendorPartNumber?: string;
    description?: string;
    vendorName?: string;
    vpnCategory?: string;
    price?: { quotePrice?: number; msrp?: number; extendedQuotePrice?: number };
  }[];
  extendedQuotePriceTotal?: number;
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

let pendingToken: Promise<string> | undefined;

/** Consultas simultâneas esperam o mesmo pedido de token, em vez de cada uma pedir o seu. */
function getAccessToken(config: IngramConfig): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return Promise.resolve(cachedToken.value);
  pendingToken ??= fetchAccessToken(config).finally(() => { pendingToken = undefined; });
  return pendingToken;
}

async function fetchAccessToken(config: IngramConfig) {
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

/**
 * Cache em memória do servidor. O cache do fetch do Next não serve aqui: o IM-CorrelationID muda a cada
 * chamada e entra na chave, então nada seria reaproveitado. tags permitem derrubar itens pelo webhook.
 */
const memoryCache = new Map<string, { expiresAt: number; tags: string[]; value: Promise<unknown> }>();

export function invalidateIngramCache(tags: string[]) {
  const wanted = new Set(tags);
  let removed = 0;
  for (const [key, entry] of memoryCache) {
    if (entry.tags.some((tag) => wanted.has(tag))) {
      memoryCache.delete(key);
      removed += 1;
    }
  }
  return removed;
}

function cached<T>(key: string, seconds: number, tags: string[], load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = memoryCache.get(key);
  if (hit && hit.expiresAt > now) return hit.value as Promise<T>;
  if (memoryCache.size > 2000) for (const [entryKey, entry] of memoryCache) if (entry.expiresAt <= now || memoryCache.size > 1500) memoryCache.delete(entryKey);
  const value = load();
  memoryCache.set(key, { expiresAt: now + seconds * 1000, tags, value });
  value.catch(() => memoryCache.delete(key));
  return value;
}

async function ingramFetch<T>(config: IngramConfig, path: string, init: RequestInit & { revalidate?: number; tags?: string[] } = {}): Promise<T> {
  const { revalidate, tags = [], ...rest } = init;
  if (revalidate) return cached(`${rest.method ?? "GET"} ${path} ${typeof rest.body === "string" ? rest.body : ""}`, revalidate, tags, () => ingramFetch<T>(config, path, rest));
  const token = await getAccessToken(config);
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
    cache: "no-store",
  });
  if (response.status === 401) cachedToken = undefined;
  if (!response.ok) throw new IngramError(`A Ingram respondeu ${response.status} em ${path.split("?")[0]}`, response.status, await errorDetail(response));
  if (response.status === 204) return {} as T;
  return (await response.json()) as T;
}

/**
 * extra: filtros da busca, como category e vendor. O resultado (sem preço nem estoque) fica em disco: vale
 * por revalidate segundos e, até 24 horas, ainda aparece enquanto a lista nova é buscada. revalidate 0 não usa cache.
 */
export function searchIngramCatalog(config: IngramConfig, keyword: string, pageNumber: number, pageSize: number, extra: Record<string, string> = {}, revalidate = 600) {
  const params = new URLSearchParams({ pageNumber: String(pageNumber), pageSize: String(pageSize) });
  for (const [name, value] of Object.entries(extra)) if (value) params.set(name, value);
  if (keyword) params.set("keyword", keyword);
  const load = () => ingramFetch<IngramSearchResponse>(config, `/resellers/v6/catalog?${params}`, { method: "GET" });
  if (!revalidate) return load();
  return catalogStore.get(`busca ${config.baseUrl} ${config.countryCode} ${params}`, { freshMs: revalidate * 1000, staleMs: 24 * HOUR, load, keep: (result) => Boolean(result.catalog?.length) });
}

/** Etiqueta de cache do preço/estoque de um item, invalidada pelo aviso de estoque da Ingram (webhook). */
export const stockTag = (ingramPartNumber: string) => `pna:${ingramPartNumber.toUpperCase()}`;

/** shipToState: UF de entrega. A Ingram Brasil calcula o preço conforme o estado (atributo shiptostatebrazil). */
export async function getIngramPriceAndAvailability(config: IngramConfig, partNumbers: string[], shipToState?: string, options: { discounts?: boolean; cacheSeconds?: number } = {}) {
  if (!partNumbers.length) return [];
  const params = new URLSearchParams({ includeAvailability: "true", includePricing: "true", includeProductAttributes: "false" });
  const skus = partNumbers.slice(0, 50);
  const result = await ingramFetch<IngramPriceAvailability[]>(config, `/resellers/v6/catalog/priceandavailability?${params}`, {
    method: "POST",
    // Cache curto; o aviso de estoque da Ingram derruba o cache do item na hora (ver /api/loja/webhooks/ingram).
    ...(options.cacheSeconds ? { revalidate: options.cacheSeconds, tags: ["pna", ...skus.map(stockTag)] } : {}),
    body: JSON.stringify({
      ...(options.discounts ? { showAvailableDiscounts: true } : {}),
      products: skus.map((ingramPartNumber) => ({
      ingramPartNumber,
      ...(shipToState ? { additionalAttributes: [{ attributeName: "shiptostatebrazil", attributeValue: shipToState }] } : {}),
    })) }),
  });
  return Array.isArray(result) ? result : [];
}

/** Cotações ativas da Ingram (inclui preços especiais negociados com o fabricante). */
/** A busca de cotações exige o e-mail do usuário cadastrado na Ingram (INGRAM_CUSTOMER_CONTACT). */
function quoteHeaders(): Record<string, string> {
  const contact = process.env.INGRAM_CUSTOMER_CONTACT?.trim();
  if (!contact) throw new IngramError("Cadastre INGRAM_CUSTOMER_CONTACT (e-mail do seu usuário no portal da Ingram) para ver as cotações", 400);
  return { "IM-CustomerContact": contact };
}

export async function searchIngramQuotes(config: IngramConfig, pageNumber = 1) {
  const params = new URLSearchParams({ pageNumber: String(pageNumber), pageSize: "50" });
  const result = await ingramFetch<{ recordsFound?: number; quotes?: IngramQuoteSummary[] }>(config, `/resellers/v6/quotes/search?${params}`, { method: "GET", headers: quoteHeaders() });
  return { total: Number(result.recordsFound ?? result.quotes?.length ?? 0), quotes: result.quotes ?? [] };
}

export function getIngramQuote(config: IngramConfig, quoteNumber: string) {
  return ingramFetch<IngramQuoteDetail>(config, `/resellers/v6/quotes/${encodeURIComponent(quoteNumber)}`, { method: "GET", headers: quoteHeaders() });
}

/** Estimativa de frete e dias de transporte. Ainda não se sabe se a Ingram Brasil atende: ver /api/loja/entrega. */
export function getIngramFreightEstimate(config: IngramConfig, item: { sku: string; quantity: number }, address: { city: string; state: string; postalCode: string }) {
  return ingramFetch<unknown>(config, "/resellers/v6/freightestimate", {
    method: "POST",
    headers: quoteHeaders(),
    body: JSON.stringify({
      shipToAddress: [{ companyName: "Cliente", addressLine1: "Centro", ...address, countryCode: config.countryCode }],
      lines: [{ customerLineNumber: "1", ingramPartNumber: item.sku, quantity: String(item.quantity) }],
    }),
  });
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
  let sample: IngramCatalogItem | undefined;
  const variants: [string, string, Record<string, string>][] = [
    ["catalogo_notebook", "notebook", {}],
    ["catalogo_sem_filtro", "", {}],
  ];
  for (const [step, keyword, extra] of variants) {
    await run(step, async () => {
      const result = await searchIngramCatalog(config, keyword, 1, 5, extra, 0);
      sample ??= result.catalog?.find((item) => item.ingramPartNumber && item.category && item.vendorName);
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
  if (sample) {
    await run("filtro_categoria", async () => `${sample!.category}: ${(await searchIngramCatalog(config, "", 1, 5, { category: sample!.category! }, 0)).recordsFound ?? 0} resultados`);
    await run("filtro_fabricante", async () => `${sample!.vendorName}: ${(await searchIngramCatalog(config, "", 1, 5, { vendor: sample!.vendorName! }, 0)).recordsFound ?? 0} resultados`);
    await run("campos_catalogo", async () => JSON.stringify({ authorizedToPurchase: sample!.authorizedToPurchase, endUserRequired: sample!.endUserRequired, replacementSku: sample!.replacementSku, hasDiscounts: sample!.hasDiscounts }));
  }
  if (sku) await run("armazens", async () => {
    const [entry] = await getIngramPriceAndAvailability(config, [sku!], "PR");
    return JSON.stringify({ acceptBackOrder: entry?.acceptBackOrder, endUserInfoRequired: entry?.endUserInfoRequired, retail: entry?.pricing?.retailPrice, warehouses: entry?.availability?.availabilityByWarehouse?.slice(0, 6) });
  });
  await run("descontos", async () => {
    const result = await searchIngramCatalog(config, "", 1, 20, { hasDiscounts: "true" }, 0);
    const skus = (result.catalog ?? []).map((item) => item.ingramPartNumber!).filter(Boolean);
    const entries = await getIngramPriceAndAvailability(config, skus, "PR", { discounts: true });
    const withDiscount = entries.filter((entry) => entry.discounts?.some((discount) => discount.quantityDiscounts?.length || discount.specialPricing?.length)).slice(0, 3);
    return `${result.recordsFound ?? 0} itens com desconto; exemplos: ${JSON.stringify(withDiscount.map((entry) => ({ sku: entry.ingramPartNumber, custo: entry.pricing?.customerPrice, descontos: entry.discounts })))}`.slice(0, 1500);
  });
  await run("cotacoes_ingram", async () => {
    const result = await searchIngramQuotes(config);
    return `${result.total} cotações ativas`;
  });
  return { ...summary, steps };
}
