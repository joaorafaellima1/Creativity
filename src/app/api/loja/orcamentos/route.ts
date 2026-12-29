import { after, NextResponse } from "next/server";
import { company } from "@/config/company";
import { quoteNotice } from "@/lib/notify";
import { createIpLimiter } from "@/lib/rate-limit";
import { quoteSnapshot } from "@/lib/store/catalog";
import { isValidCnpj, normalizeState } from "@/lib/store/cnpj.mjs";
import { cleanDomainPrefix, splitName } from "@/lib/store/cloud-order.mjs";
import { addQuote } from "@/lib/store/storage";
import { notifyTeam } from "@/lib/whatsapp/service";

export const dynamic = "force-dynamic";

/** 8 orçamentos a cada 10 minutos por IP. */
const allowed = createIpLimiter(8, 600_000);

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export async function POST(request: Request) {
  if (!allowed(request)) return NextResponse.json({ error: "Muitas solicitações. Tente novamente em alguns minutos." }, { status: 429 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Pedido inválido" }, { status: 400 });
  }
  const customerInput = (body.customer ?? {}) as Record<string, unknown>;
  const customer = {
    name: text(customerInput.name, 100),
    company: text(customerInput.company, 120),
    cnpj: text(customerInput.cnpj, 18),
    email: text(customerInput.email, 254),
    phone: text(customerInput.phone, 32),
    city: text(customerInput.city, 80),
    notes: text(customerInput.notes, 600),
  };
  if (!customer.name || !customer.company || !customer.email.includes("@") || !isValidCnpj(customer.cnpj)) {
    return NextResponse.json({ error: "Dados do cliente incompletos" }, { status: 400 });
  }
  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 100) : [];
  const items = rawItems.flatMap((entry) => {
    const item = entry as Record<string, unknown>;
    const sku = text(item.sku, 40);
    const quantity = Math.max(1, Math.min(999, Math.floor(Number(item.quantity) || 1)));
    if (!sku) return [];
    return [{ sku, name: text(item.name, 200) || sku, quantity, shownPrice: typeof item.price === "number" && item.price > 0 ? item.price : null, state: text(item.state, 2) }];
  });
  if (!items.length) return NextResponse.json({ error: "Orçamento sem itens" }, { status: 400 });

  const state = normalizeState(items.find((item) => item.state)?.state);
  // Itens da nuvem (prefixo "nuvem-") não passam pela Reseller API.
  const physical = [...new Set(items.filter((item) => !item.sku.startsWith("nuvem-")).map((item) => item.sku))];
  const snapshot = await quoteSnapshot(physical, state).catch(() => new Map<string, { price: number | null; cost: number | null; inStock: boolean }>());
  const endUserInput = (body.endUser ?? undefined) as Record<string, unknown> | undefined;
  // Dados para ativar as assinaturas de nuvem: só são guardados se o orçamento tiver item de nuvem.
  const cloudInput = (body.cloud ?? undefined) as Record<string, unknown> | undefined;
  const hasCloud = items.some((item) => item.sku.startsWith("nuvem-"));
  const signer = splitName(customer.name);
  const cloud = hasCloud && cloudInput && text(cloudInput.street, 160)
    ? {
        tenant: cloudInput.tenant === "existing" ? ("existing" as const) : ("new" as const),
        domainPrefix: cloudInput.tenant === "existing" ? undefined : cleanDomainPrefix(cloudInput.domainPrefix) || undefined,
        msAccountId: cloudInput.tenant === "existing" ? text(cloudInput.msAccountId, 120) || undefined : undefined,
        street: text(cloudInput.street, 160),
        district: text(cloudInput.district, 80) || undefined,
        city: text(cloudInput.city, 80),
        state: normalizeState(text(cloudInput.state, 2)),
        postalCode: text(cloudInput.postalCode, 9).replace(/\D/g, ""),
        signer: { ...signer, email: customer.email, phone: customer.phone },
        // A data do aceite é a do servidor, no momento em que o pedido chegou.
        mcaAcceptedAt: cloudInput.mcaAccepted === true ? new Date().toISOString() : undefined,
      }
    : undefined;
  const record = await addQuote({
    channel: text(body.channel, 20) || "site",
    state,
    customer,
    endUser: endUserInput && text(endUserInput.company, 120)
      ? { company: text(endUserInput.company, 120), cnpj: text(endUserInput.cnpj, 18), contact: text(endUserInput.contact, 100), email: text(endUserInput.email, 254) }
      : undefined,
    cloud,
    lines: items.map((item) => {
      const live = snapshot.get(item.sku);
      return { sku: item.sku, name: item.name, quantity: item.quantity, shownPrice: item.shownPrice, price: live?.price ?? item.shownPrice, cost: live?.cost ?? null, inStock: live?.inStock };
    }),
  });
  after(() => notifyTeam(quoteNotice(record, `${company.siteUrl}/loja/admin/orcamentos/${record.id}`)));
  return NextResponse.json({ number: record.number });
}
