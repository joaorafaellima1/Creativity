import { HOUR, icecatStore } from "@/lib/store/persistent";

/**
 * Imagens dos produtos pelo Open Icecat (https://icecat.biz), já que a API da Ingram não traz fotos.
 * Precisa de ICECAT_USERNAME (conta gratuita). Sem ele, a loja mostra o ícone da categoria.
 * Manual: https://iceclog.com/manual-for-icecat-json-product-requests/
 */

const brandAliases: Record<string, string> = {
  "HP INC.": "HP",
  "HP INC": "HP",
  "HEWLETT PACKARD ENTERPRISE": "HPE",
  "DELL CLIENT": "Dell",
  "DELL ENTERPRISE": "Dell",
  "LENOVO PCS": "Lenovo",
  "LENOVO DCG": "Lenovo",
  "ASUS NOTEBOOK": "ASUS",
  "ACER NOTEBOOK": "Acer",
};

export function icecatBrand(vendorName?: string) {
  const name = vendorName?.trim().toUpperCase();
  if (!name) return undefined;
  return brandAliases[name] ?? name.split(/\s+/)[0];
}

type IcecatImage = { HighPic?: string; Pic500x500?: string; LowPic?: string; ThumbPic?: string };
type IcecatText = { Value?: string };
type IcecatData = {
  Image?: IcecatImage;
  Gallery?: { Pic500x500?: string; Pic?: string; No?: number }[];
  GeneralInfo?: { Title?: string; SummaryDescription?: { LongSummaryDescription?: string; ShortSummaryDescription?: string } };
  FeaturesGroups?: { FeatureGroup?: { Name?: IcecatText }; Features?: { Feature?: { Name?: IcecatText }; PresentationValue?: string }[] }[];
};

export type ProductContent = {
  images: string[];
  summary?: string;
  specs: { group: string; items: { name: string; value: string }[] }[];
};

const https = (url?: string) => (url?.startsWith("https://") ? url : undefined);

async function fetchIcecat(params: Record<string, string>, content: string): Promise<IcecatData | null> {
  const username = process.env.ICECAT_USERNAME?.trim();
  if (!username) return null;
  const token = process.env.ICECAT_API_TOKEN?.trim();
  const query = new URLSearchParams({ lang: "PT", shopname: username, content, ...params });
  const response = await fetch(`https://live.icecat.biz/api?${query}`, {
    headers: { Accept: "application/json", ...(token ? { "api-token": token } : {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (response.ok) return ((await response.json()) as { data?: IcecatData }).data ?? null;
  // 4xx é "produto não encontrado" ou fora do Open Icecat; limite de uso e falha do servidor não são resposta.
  if (response.status >= 500 || response.status === 408 || response.status === 429 || response.status === 401) throw new Error(`Icecat ${response.status}`);
  return null;
}

type ProductKey = { gtin?: string; brand?: string; code?: string };

/**
 * Guarda a resposta do Icecat em disco, inclusive quando não há foto. Depois de 1 dia, mostra o que tem e
 * confere de novo em segundo plano. Falha de rede não é guardada, e a loja segue sem a foto.
 */
async function remembered<T>(kind: string, { gtin, brand, code }: ProductKey, load: () => Promise<T | null>): Promise<T | null> {
  try {
    const saved = await icecatStore.get(`${kind} ${gtin ?? ""}|${brand ?? ""}|${code ?? ""}`, { freshMs: 24 * HOUR, staleMs: 30 * 24 * HOUR, load: async () => ({ found: await load() }) });
    return saved.found;
  } catch {
    return null;
  }
}

async function lookup(params: Record<string, string>) {
  const image = (await fetchIcecat(params, "image"))?.Image;
  return https(image?.Pic500x500) ?? https(image?.LowPic) ?? https(image?.HighPic) ?? null;
}

/** Procura a foto pelo código de barras e, se não achar, pela marca + código do fabricante. */
export async function getProductImage(product: ProductKey) {
  if (!process.env.ICECAT_USERNAME?.trim()) return null;
  return remembered("foto", product, () => findImage(product));
}

async function findImage({ gtin, brand, code }: ProductKey) {
  const digits = gtin?.replace(/\D/g, "");
  if (digits && digits.length >= 8) {
    const byGtin = await lookup({ GTIN: digits });
    if (byGtin) return byGtin;
  }
  const icecatBrandName = icecatBrand(brand);
  if (!icecatBrandName || !code) return null;
  const byCode = await lookup({ Brand: icecatBrandName, ProductCode: code });
  if (byCode || !code.includes("#")) return byCode;
  return lookup({ Brand: icecatBrandName, ProductCode: code.split("#")[0] });
}

/** Ficha completa do Icecat (fotos, resumo e especificações) para a página do produto. */
export async function getProductContent(product: ProductKey): Promise<ProductContent | null> {
  if (!process.env.ICECAT_USERNAME?.trim()) return null;
  return remembered("ficha", product, () => findContent(product));
}

async function findContent({ gtin, brand, code }: ProductKey): Promise<ProductContent | null> {
  const content = "image,gallery,generalinfo,featuregroups";
  const attempts: Record<string, string>[] = [];
  const digits = gtin?.replace(/\D/g, "");
  if (digits && digits.length >= 8) attempts.push({ GTIN: digits });
  const icecatBrandName = icecatBrand(brand);
  if (icecatBrandName && code) {
    attempts.push({ Brand: icecatBrandName, ProductCode: code });
    if (code.includes("#")) attempts.push({ Brand: icecatBrandName, ProductCode: code.split("#")[0] });
  }
  for (const params of attempts) {
    const data = await fetchIcecat(params, content);
    if (!data) continue;
    const gallery = (data.Gallery ?? []).sort((a, b) => (a.No ?? 0) - (b.No ?? 0)).map((item) => https(item.Pic500x500) ?? https(item.Pic));
    const main = https(data.Image?.Pic500x500) ?? https(data.Image?.HighPic);
    const images = [...new Set([main, ...gallery].filter((url): url is string => Boolean(url)))].slice(0, 8);
    const specs = (data.FeaturesGroups ?? []).map((group) => ({
      group: group.FeatureGroup?.Name?.Value ?? "Características",
      items: (group.Features ?? []).flatMap((feature) => {
        const name = feature.Feature?.Name?.Value;
        const value = feature.PresentationValue;
        return name && value ? [{ name, value }] : [];
      }),
    })).filter((group) => group.items.length);
    const summary = data.GeneralInfo?.SummaryDescription?.LongSummaryDescription || data.GeneralInfo?.SummaryDescription?.ShortSummaryDescription;
    return { images, summary, specs };
  }
  return null;
}
