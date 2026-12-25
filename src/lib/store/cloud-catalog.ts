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
  /** Prazo de compromisso, por exemplo "compromisso de 1 ano". */
  term?: string;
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

function termLabel(term?: CloudApiProduct["subscriptionPeriod"]) {
  const duration = term?.duration ?? 1;
  const type = term?.type?.toLowerCase();
  if (type?.startsWith("year")) return duration === 1 ? "compromisso de 1 ano" : `compromisso de ${duration} anos`;
  if (type?.startsWith("month")) return duration === 1 ? "mensal, sem compromisso anual" : duration === 12 ? "compromisso de 1 ano" : `compromisso de ${duration} meses`;
  return undefined;
}

export const MICROSOFT_SERVICE = "Microsoft 365 e licenças Microsoft";
// A Ingram coloca as licenças Microsoft NCE no catálogo próprio ("inhouse-products"), junto com outros fabricantes.
const MICROSOFT_NAME = /^(microsoft|office 365|exchange|sharepoint|onedrive|teams|dynamics 365|power (bi|apps|automate|pages)|windows|project|visio|copilot|defender|intune|entra|enterprise mobility)/i;

/** Nome de serviço amigável: a Ingram chama o catálogo próprio de "inhouse-products". */
export const serviceLabel = (service: string) => (service === "inhouse-products" ? "Outros softwares" : service);

const recurringOf = (list?: CloudApiProduct["prices"]) => list?.find((price) => price.type === "recurring") ?? list?.[0];

function toProduct(item: CloudApiProduct, markup: number, usd: UsdRate | null): CloudProduct | null {
  if (!item.mpn || !item.name) return null;
  // A margem vai sobre o custo da Creativity (costs); prices é o preço sugerido ao cliente final e só serve de reserva.
  const recurring = recurringOf(item.costs) ?? recurringOf(item.prices);
  const amount = Number(recurring?.amount);
  const currency = recurring?.currency?.toUpperCase();
  // Custo em reais: BRL direto; USD convertido pelo PTAX do dia (ver fx.ts). Outra moeda fica sob consulta.
  const factor = !currency || currency === "BRL" || currency === "BRR" ? 1 : currency === "USD" && usd ? usd.rate : null;
  const service = item.serviceName === "inhouse-products" && MICROSOFT_NAME.test(item.name) ? MICROSOFT_SERVICE : item.serviceName || "Nuvem";
  return {
    // O mesmo código aparece com prazos e cobranças diferentes; cada combinação é um item do orçamento.
    sku: `nuvem-${item.mpn}-${item.subscriptionPeriod?.duration ?? 1}${item.subscriptionPeriod?.type?.[0] ?? "m"}-${item.billingPeriod?.duration ?? 1}${item.billingPeriod?.type?.[0] ?? "m"}`,
    mpn: item.mpn,
    name: item.name,
    service,
    price: factor !== null && amount > 0 ? salePrice({ customerPrice: amount * factor }, markupFor(`assinatura ${service}`, categoryMargins, markup)) : null,
    period: periodLabel(item.billingPeriod),
    term: termLabel(item.subscriptionPeriod),
    minimumQuantity: Number(item.minimumQuantity) || undefined,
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
    const services = [...new Set(all.map((product) => product.service))].sort((a, b) => Number(b === MICROSOFT_SERVICE) - Number(a === MICROSOFT_SERVICE) || a.localeCompare(b, "pt-BR"));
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
