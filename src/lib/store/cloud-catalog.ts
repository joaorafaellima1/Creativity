import { categoryMargins } from "@/data/store-margins";
import { CloudError, getCloudConfig, listCloudProducts, type CloudApiProduct } from "@/lib/store/cloud";
import { getUsdRate, type UsdRate } from "@/lib/store/fx";
import { markupFor, parseMarkup, salePrice } from "@/lib/store/pricing.mjs";

export type CloudProduct = {
  sku: string;
  mpn: string;
  name: string;
  service: string;
  /** Preço de venda por licença no período, com a margem de assinaturas. null = sob consulta. */
  price: number | null;
  period: string;
  minimumQuantity?: number;
};

export type CloudCatalog = { configured: boolean; products: CloudProduct[]; total: number; page: number; totalPages: number; services: string[]; usd?: UsdRate | null; error?: string };

export const CLOUD_PAGE_SIZE = 24;

function periodLabel(billing?: CloudApiProduct["billingPeriod"]) {
  const duration = billing?.duration ?? 1;
  const type = billing?.type?.toLowerCase();
  if (type?.startsWith("year")) return duration === 1 ? "por ano" : `a cada ${duration} anos`;
  if (type?.startsWith("month")) return duration === 1 ? "por mês" : duration === 12 ? "por ano" : `a cada ${duration} meses`;
  if (type?.startsWith("day")) return `a cada ${duration} dias`;
  return "por período";
}

/** Nome de serviço amigável: a Ingram chama o catálogo próprio de "inhouse-products". */
export const serviceLabel = (service: string) => (service === "inhouse-products" ? "Outros softwares" : service);

function toProduct(item: CloudApiProduct, markup: number, usd: UsdRate | null): CloudProduct | null {
  if (!item.mpn || !item.name) return null;
  const recurring = item.prices?.find((price) => price.type === "recurring") ?? item.prices?.[0];
  const amount = Number(recurring?.amount);
  const currency = recurring?.currency?.toUpperCase();
  // Custo em reais: BRL direto; USD convertido pelo PTAX do dia (ver fx.ts). Outra moeda fica sob consulta.
  const factor = !currency || currency === "BRL" || currency === "BRR" ? 1 : currency === "USD" && usd ? usd.rate : null;
  const service = item.serviceName || "Nuvem";
  return {
    sku: `nuvem-${item.mpn}`,
    mpn: item.mpn,
    name: item.name,
    service,
    price: factor !== null && amount > 0 ? salePrice({ customerPrice: amount * factor }, markupFor(`assinatura ${service}`, categoryMargins, markup)) : null,
    period: periodLabel(item.billingPeriod),
    minimumQuantity: item.minimumQuantity,
  };
}

export async function getCloudCatalog(query: string, service: string, page: number): Promise<CloudCatalog> {
  const config = getCloudConfig();
  const empty = { configured: Boolean(config), products: [], total: 0, page, totalPages: 1, services: [] };
  if (!config) return empty;
  try {
    const markup = parseMarkup(process.env.STORE_MARKUP_PERCENT);
    const [items, usd] = await Promise.all([listCloudProducts(config), getUsdRate()]);
    const all = items.flatMap((item) => toProduct(item, markup, usd) ?? []);
    const services = [...new Set(all.map((product) => product.service))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const filtered = all.filter((product) =>
      (!service || product.service === service) &&
      terms.every((term) => `${product.name} ${product.mpn} ${product.service}`.toLowerCase().includes(term)));
    const totalPages = Math.max(1, Math.ceil(filtered.length / CLOUD_PAGE_SIZE));
    return { ...empty, usd, services, total: filtered.length, totalPages, products: filtered.slice((page - 1) * CLOUD_PAGE_SIZE, page * CLOUD_PAGE_SIZE) };
  } catch (error) {
    console.error("[loja] nuvem", error instanceof CloudError ? `${error.status} ${error.message} ${error.detail}` : error);
    return { ...empty, error: "Não foi possível consultar as assinaturas de nuvem agora. Tente novamente em alguns minutos ou fale com a Creativity." };
  }
}
