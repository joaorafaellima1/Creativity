import { CloudError, cloudFetch, getCloudConfig, listCloudProducts, type CloudApiProduct, type CloudConfig } from "@/lib/store/cloud";
import { MICROSOFT_NAME } from "@/lib/store/cloud-labels";
import { customerPayload, missingForCloudOrder, orderPayload, parseCloudSku, type CloudOrderLine } from "@/lib/store/cloud-order.mjs";
import type { QuoteRecord } from "@/lib/store/storage";

/**
 * Pedido de assinaturas na Ingram Cloud a partir de um orçamento da loja.
 * Consultar (cliente e estimativa) não cria nada. Criar cliente e pedido só funciona com STORE_CLOUD_ORDERS=on.
 */
export const cloudOrdersEnabled = () => process.env.STORE_CLOUD_ORDERS?.trim().toLowerCase() === "on";

const samePeriod = (a?: { type?: string; duration?: number }, b?: { type?: string; duration?: number }) =>
  Boolean(a && b && a.type?.[0] === b.type?.[0] && (a.duration ?? 1) === (b.duration ?? 1));

/** Liga cada item de nuvem do orçamento ao produto do catálogo, com prazo e cobrança. */
export async function cloudOrderLines(quote: QuoteRecord, config: CloudConfig): Promise<CloudOrderLine[]> {
  const cloudLines = quote.lines.filter((line) => line.sku.startsWith("nuvem-"));
  if (!cloudLines.length) return [];
  const catalog = await listCloudProducts(config);
  return cloudLines.map((line) => {
    const parsed = parseCloudSku(line.sku);
    const matches = catalog.filter((item) => item.mpn === parsed.mpn);
    const item: CloudApiProduct | undefined = parsed.subscriptionPeriod
      ? matches.find((entry) => samePeriod(entry.subscriptionPeriod, parsed.subscriptionPeriod) && samePeriod(entry.billingPeriod, parsed.billingPeriod))
      : undefined;
    const chosen = item ?? (parsed.subscriptionPeriod ? undefined : matches[0]);
    const cost = chosen?.costs?.find((entry) => entry.type === "recurring") ?? chosen?.costs?.[0];
    return {
      minimumQuantity: Number(chosen?.minimumQuantity) || undefined,
      maximumQuantity: Number(chosen?.maximumQuantity) || undefined,
      cost: cost && Number(cost.amount) > 0 ? { amount: Number(cost.amount), currency: cost.currency ?? "USD" } : undefined,
      sku: line.sku,
      name: line.name,
      mpn: parsed.mpn,
      quantity: line.quantity,
      found: parsed.subscriptionPeriod ? Boolean(item) : matches.length > 0,
      microsoft: Boolean((item ?? matches[0])?.serviceName === "inhouse-products" && MICROSOFT_NAME.test((item ?? matches[0])?.name ?? "")),
      billingPeriod: item?.billingPeriod ? { type: item.billingPeriod.type ?? "month", duration: item.billingPeriod.duration ?? 1 } : parsed.billingPeriod,
      subscriptionPeriod: item?.subscriptionPeriod ? { type: item.subscriptionPeriod.type ?? "month", duration: item.subscriptionPeriod.duration ?? 1 } : parsed.subscriptionPeriod,
    };
  });
}

/** Rascunho completo: itens, o que falta e os corpos exatos que iriam para a Ingram. */
export async function cloudOrderDraft(quote: QuoteRecord) {
  const config = getCloudConfig();
  if (!config) return { configured: false as const };
  const lines = await cloudOrderLines(quote, config);
  return {
    configured: true as const,
    lines,
    missing: missingForCloudOrder(quote, lines),
    customer: customerPayload(quote),
    order: orderPayload(quote, lines, quote.cloudOrder?.customerId ?? "(definido quando o cliente for criado na Ingram)"),
  };
}

type CloudCustomer = { id?: string; name?: string; taxRegId?: string; externalId?: string; status?: string };

/** Procura o cliente na Ingram pelo CNPJ. Só leitura. */
export async function findCloudCustomer(config: CloudConfig, cnpj: string) {
  const wanted = cnpj.replace(/\D/g, "");
  for (let offset = 0; offset < 5000; offset += 100) {
    const page = await cloudFetch<{ data?: CloudCustomer[]; pagination?: { total?: number } }>(config, `customers?offset=${offset}&limit=100`);
    const found = page.data?.find((customer) => [customer.taxRegId, customer.externalId].some((value) => value?.replace(/\D/g, "") === wanted));
    if (found) return found;
    if (!page.data?.length || offset + 100 >= (page.pagination?.total ?? 0)) return undefined;
  }
  return undefined;
}

/** Estimativa de preço da Ingram para o pedido. Não cria nada, mas exige o cliente já cadastrado. */
export async function estimateCloudOrder(config: CloudConfig, body: Record<string, unknown>) {
  const result = await cloudFetch<{ total?: number | string; currency?: string; products?: unknown[] }>(config, "orders/estimate", 60_000, body);
  return { total: Number(result.total) || 0, currency: result.currency ?? "USD" };
}

export async function createCloudCustomer(config: CloudConfig, body: Record<string, unknown>) {
  if (!cloudOrdersEnabled()) throw new Error("Envio desligado (STORE_CLOUD_ORDERS)");
  return cloudFetch<CloudCustomer>(config, "customers", 60_000, body);
}

export async function createCloudOrder(config: CloudConfig, body: Record<string, unknown>) {
  if (!cloudOrdersEnabled()) throw new Error("Envio desligado (STORE_CLOUD_ORDERS)");
  return cloudFetch<{ id?: string; status?: string }>(config, "orders", 90_000, body);
}

export async function getCloudOrder(config: CloudConfig, id: string) {
  return cloudFetch<{ id?: string; status?: string }>(config, `orders/${encodeURIComponent(id)}`);
}

export const cloudErrorText = (error: unknown) =>
  error instanceof CloudError ? `${error.message}${error.detail ? `: ${error.detail.slice(0, 300)}` : ""}` : String((error as Error)?.message ?? error).slice(0, 300);
