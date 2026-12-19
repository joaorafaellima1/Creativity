import { NextResponse } from "next/server";
import { quoteSnapshot } from "@/lib/store/catalog";
import { isValidCnpj, normalizeState } from "@/lib/store/cnpj.mjs";
import { addQuote } from "@/lib/store/storage";

export const dynamic = "force-dynamic";

const recent = new Map<string, number[]>();

/** Limite simples por IP: 8 orçamentos a cada 10 minutos. */
function allowed(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((time) => now - time < 600_000);
  if (hits.length >= 8) return false;
  recent.set(ip, [...hits, now]);
  if (recent.size > 5000) recent.clear();
  return true;
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowed(ip)) return NextResponse.json({ error: "Muitas solicitações. Tente novamente em alguns minutos." }, { status: 429 });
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
  const record = await addQuote({
    channel: text(body.channel, 20) || "site",
    state,
    customer,
    endUser: endUserInput && text(endUserInput.company, 120)
      ? { company: text(endUserInput.company, 120), cnpj: text(endUserInput.cnpj, 18), contact: text(endUserInput.contact, 100), email: text(endUserInput.email, 254) }
      : undefined,
    lines: items.map((item) => {
      const live = snapshot.get(item.sku);
      return { sku: item.sku, name: item.name, quantity: item.quantity, shownPrice: item.shownPrice, price: live?.price ?? item.shownPrice, cost: live?.cost ?? null, inStock: live?.inStock };
    }),
  });
  return NextResponse.json({ number: record.number });
}
