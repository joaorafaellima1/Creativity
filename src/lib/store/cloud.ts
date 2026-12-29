/**
 * Ingram Micro Cloud Marketplace API (assinaturas de nuvem: Microsoft 365 CSP, Azure etc.).
 * Uso exclusivo no servidor. Credenciais no painel da Hostinger:
 *   INGRAM_CLOUD_API_URL, INGRAM_CLOUD_USERNAME, INGRAM_CLOUD_PASSWORD,
 *   INGRAM_CLOUD_SUBSCRIPTION_KEY, INGRAM_CLOUD_MARKETPLACE (padrão "br").
 * Documentação: https://developer.ingrammicro.com/sites/default/files/2025-11/Cloud%20Marketplace%20API.pdf
 */

import { catalogStore, HOUR } from "@/lib/store/persistent";

export type CloudConfig = { baseUrl: string; username: string; password: string; subscriptionKey: string; marketplace: string; clientId?: string };

export type CloudApiProduct = {
  mpn?: string;
  serviceName?: string;
  name?: string;
  minimumQuantity?: number;
  maximumQuantity?: number;
  /** Preço sugerido pela Ingram ao cliente final. */
  prices?: { currency?: string; amount?: number | string; type?: string }[];
  /** Custo da revenda (Creativity). É sobre ele que a margem é aplicada. */
  costs?: { currency?: string; amount?: number | string; type?: string }[];
  billingPeriod?: { type?: string; duration?: number };
  /** Prazo de compromisso da assinatura (mensal, anual, 3 anos). */
  subscriptionPeriod?: { type?: string; duration?: number };
};

export function getCloudConfig(): CloudConfig | null {
  const baseUrl = process.env.INGRAM_CLOUD_API_URL?.trim();
  const username = process.env.INGRAM_CLOUD_USERNAME?.trim();
  const password = process.env.INGRAM_CLOUD_PASSWORD?.trim();
  const subscriptionKey = process.env.INGRAM_CLOUD_SUBSCRIPTION_KEY?.trim();
  if (!baseUrl?.startsWith("https://") || !username || !password || !subscriptionKey) return null;
  return {
    baseUrl: baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`,
    username,
    password,
    subscriptionKey,
    marketplace: process.env.INGRAM_CLOUD_MARKETPLACE?.trim().toLowerCase() || "br",
    clientId: process.env.INGRAM_CLOUD_CLIENT_ID?.trim() || undefined,
  };
}

export class CloudError extends Error {
  constructor(message: string, readonly status: number, readonly detail = "") {
    super(message);
    this.name = "CloudError";
  }
}

async function detail(response: Response) {
  try {
    return (await response.text()).replace(/\s+/g, " ").slice(0, 400);
  } catch {
    return "";
  }
}

let cachedToken: { value: string; expiresAt: number } | undefined;

async function getToken(config: CloudConfig) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
  const response = await fetch(new URL("token", config.baseUrl), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${Buffer.from(`${config.username}:${config.password}`).toString("base64")}`,
      "X-Subscription-Key": config.subscriptionKey,
      ...(config.clientId ? { "X-Client-Id": config.clientId } : {}),
    },
    body: JSON.stringify({ marketplace: config.marketplace }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new CloudError(`Falha na autenticação da nuvem (${response.status})`, response.status, await detail(response));
  const body = (await response.json()) as { token?: string; expiresInSeconds?: number };
  if (!body.token) throw new CloudError("A Ingram Cloud não devolveu o token", 502);
  cachedToken = { value: body.token, expiresAt: Date.now() + (body.expiresInSeconds ?? 1500) * 1000 };
  return cachedToken.value;
}

export async function cloudFetch<T>(config: CloudConfig, path: string, timeoutMs = 60_000, body?: unknown): Promise<T> {
  const token = await getToken(config);
  const response = await fetch(new URL(path, config.baseUrl), {
    method: body === undefined ? "GET" : "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: {
      Accept: "application/json",
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      Authorization: `Bearer ${token}`,
      "X-Subscription-Key": config.subscriptionKey,
      ...(config.clientId ? { "X-Client-Id": config.clientId } : {}),
    },
    cache: "no-store",
    // A lista de produtos da Ingram Cloud pode levar dezenas de segundos na primeira consulta.
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (response.status === 401) cachedToken = undefined;
  if (!response.ok) throw new CloudError(`A Ingram Cloud respondeu ${response.status} em ${path.split("?")[0]}`, response.status, await detail(response));
  return (await response.json()) as T;
}

const PAGE = 100;
const MAX_PRODUCTS = 10_000;

async function loadAllProducts(config: CloudConfig) {
  const first = await cloudFetch<{ data?: CloudApiProduct[]; pagination?: { total?: number } }>(config, `products?offset=0&limit=${PAGE}`);
  const total = Math.min(MAX_PRODUCTS, first.pagination?.total ?? first.data?.length ?? 0);
  const offsets = Array.from({ length: Math.max(0, Math.ceil(total / PAGE) - 1) }, (_, index) => (index + 1) * PAGE);
  const products = [...(first.data ?? [])];
  // Até 6 páginas ao mesmo tempo, para não sobrecarregar a API.
  for (let index = 0; index < offsets.length; index += 6) {
    // Uma página que falha é tentada mais uma vez antes de desistir da lista inteira.
    const page = (offset: number) => cloudFetch<{ data?: CloudApiProduct[] }>(config, `products?offset=${offset}&limit=${PAGE}`);
    const pages = await Promise.all(offsets.slice(index, index + 6).map((offset) => page(offset).catch(() => page(offset))));
    for (const page of pages) products.push(...(page.data ?? []));
  }
  // Guarda só os campos que a loja usa.
  return products.map(({ mpn, serviceName, name, minimumQuantity, maximumQuantity, prices, costs, billingPeriod, subscriptionPeriod }) => ({ mpn, serviceName, name, minimumQuantity, maximumQuantity, prices, costs, billingPeriod, subscriptionPeriod }));
}

/**
 * Catálogo de nuvem liberado para a Creativity. A API não tem busca: o site lê tudo (dezenas de segundos),
 * guarda em disco por 6 horas e filtra aqui. Depois disso, por até 7 dias, mostra a lista antiga enquanto atualiza.
 */
export function listCloudProducts(config: CloudConfig): Promise<CloudApiProduct[]> {
  // "v2": a lista gravada antes do custo (costs) e do prazo não serve mais.
  return catalogStore.get(`nuvem v2 ${config.baseUrl} ${config.marketplace}`, {
    freshMs: 6 * HOUR,
    staleMs: 7 * 24 * HOUR,
    load: () => loadAllProducts(config),
    keep: (products) => products.length > 0,
  });
}

export async function diagnoseCloud() {
  const config = getCloudConfig();
  if (!config) return { configured: false as const };
  const summary = { configured: true as const, marketplace: config.marketplace };
  cachedToken = undefined;
  const attempts: { marketplace: string; result: string }[] = [];
  let working: string | undefined;
  for (const marketplace of [...new Set([config.marketplace, "br", "bra", "na", "latam", "la", "us"])]) {
    try {
      await getToken({ ...config, marketplace });
      attempts.push({ marketplace, result: "ok" });
      working = marketplace;
      break;
    } catch (error) {
      attempts.push({ marketplace, result: error instanceof CloudError ? `${error.status} ${error.detail.slice(0, 160)}` : String(error).slice(0, 160) });
      cachedToken = undefined;
    }
  }
  if (!working) return { ...summary, token: false, attempts };
  if (working !== config.marketplace) return { ...summary, token: false, attempts, hint: `Use INGRAM_CLOUD_MARKETPLACE=${working}` };
  const started = Date.now();
  try {
    const page = await cloudFetch<{ data?: CloudApiProduct[]; pagination?: { total?: number } }>(config, "products?offset=0&limit=3", 90_000);
    const sample = (await Promise.all([0, 100, 200].map((offset) => cloudFetch<{ data?: CloudApiProduct[] }>(config, `products?offset=${offset}&limit=100`, 90_000)))).flatMap((entry) => entry.data ?? []);
    const count = (values: string[]) => Object.entries(values.reduce<Record<string, number>>((acc, value) => ({ ...acc, [value]: (acc[value] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 15);
    const microsoft = sample.find((item) => /microsoft 365|office 365/i.test(item.name ?? ""));
    const stats = {
      currencies: count(sample.flatMap((item) => (item.prices ?? []).map((price) => `${price.currency}/${price.type}`))),
      services: count(sample.map((item) => item.serviceName ?? "?")),
      microsoftExample: microsoft ? { name: microsoft.name, mpn: microsoft.mpn, prices: microsoft.prices, billingPeriod: microsoft.billingPeriod } : null,
    };
    return { ...summary, token: true, attempts, stats, seconds: Math.round((Date.now() - started) / 1000), products: page.pagination?.total ?? page.data?.length ?? 0, example: page.data?.[0] ? { name: page.data[0].name, serviceName: page.data[0].serviceName, prices: page.data[0].prices, billingPeriod: page.data[0].billingPeriod } : null };
  } catch (error) {
    return { ...summary, token: true, products: false, seconds: Math.round((Date.now() - started) / 1000), detail: error instanceof CloudError ? `${error.status} ${error.detail || error.message}` : String(error).slice(0, 200) };
  }
}

/** Diagnóstico: itens crus da API cujo nome ou código contém o texto (até 20), para conferir preço e moeda. */
export async function findRawCloudProducts(text: string) {
  const config = getCloudConfig();
  if (!config) return { error: "não configurado" };
  const needle = text.toLowerCase();
  const first = await cloudFetch<{ data?: Record<string, unknown>[]; pagination?: { total?: number } }>(config, `products?offset=0&limit=${PAGE}`, 90_000);
  const total = Math.min(MAX_PRODUCTS, first.pagination?.total ?? 0);
  const matches: Record<string, unknown>[] = [];
  const take = (items?: Record<string, unknown>[]) => {
    for (const item of items ?? []) if (matches.length < 20 && `${item.name} ${item.mpn}`.toLowerCase().includes(needle)) matches.push(item);
  };
  take(first.data);
  const offsets = Array.from({ length: Math.max(0, Math.ceil(total / PAGE) - 1) }, (_, index) => (index + 1) * PAGE);
  for (let index = 0; index < offsets.length && matches.length < 20; index += 6) {
    const pages = await Promise.all(offsets.slice(index, index + 6).map((offset) => cloudFetch<{ data?: Record<string, unknown>[] }>(config, `products?offset=${offset}&limit=${PAGE}`, 90_000)));
    for (const page of pages) take(page.data);
  }
  return { total, matches };
}
