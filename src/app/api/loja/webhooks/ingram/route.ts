import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { invalidateIngramCache, stockTag } from "@/lib/store/ingram";
import { addEvents } from "@/lib/store/storage";

export const dynamic = "force-dynamic";

type Payload = {
  topic?: string;
  event?: string;
  eventId?: string;
  resource?: unknown;
};

/**
 * A Ingram assina cada aviso com x-hub-signature = Base64(HMAC-SHA512(chave secreta, eventId)).
 * Aceita também a assinatura sobre o corpo inteiro, por segurança caso a Ingram mude o formato.
 */
function validSignature(signature: string | null, secret: string, eventId: string, raw: string) {
  if (!signature) return false;
  const received = Buffer.from(signature.trim());
  return [eventId, raw].some((content) => {
    const expected = Buffer.from(createHmac("sha512", secret).update(content).digest("base64"));
    return expected.length === received.length && timingSafeEqual(expected, received);
  });
}

export async function POST(request: Request) {
  const secret = process.env.INGRAM_WEBHOOK_SECRET?.trim();
  if (!secret) return NextResponse.json({ error: "Webhook desativado" }, { status: 404 });
  const raw = await request.text();
  let payload: Payload;
  try {
    payload = JSON.parse(raw) as Payload;
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }
  if (!validSignature(request.headers.get("x-hub-signature"), secret, String(payload.eventId ?? ""), raw)) {
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
  }

  const receivedAt = new Date().toISOString();
  const topic = String(payload.topic ?? payload.event ?? "evento");
  if (Array.isArray(payload.resource)) {
    // Aviso de estoque: uma lista de itens com a nova disponibilidade.
    const resources = payload.resource as { ingramPartNumber?: string; vendorPartNumber?: string; totalAvailability?: number; skuStatus?: string }[];
    const skus = resources.map((entry) => entry.ingramPartNumber).filter((sku): sku is string => Boolean(sku));
    invalidateIngramCache(skus.map(stockTag));
    await addEvents(resources.slice(0, 50).map((entry) => ({
      receivedAt,
      topic: "Estoque",
      eventId: payload.eventId,
      summary: `${entry.ingramPartNumber ?? "?"} (${entry.vendorPartNumber ?? "-"}): ${entry.totalAvailability ?? "?"} un.${entry.skuStatus ? `, ${entry.skuStatus}` : ""}`,
    })));
  } else {
    const order = (payload.resource ?? {}) as { orderNumber?: string; customerOrderNumber?: string; eventType?: string; lines?: { lineStatus?: string }[] };
    await addEvents([{
      receivedAt,
      topic: topic.toLowerCase().includes("order") ? "Pedido" : topic,
      eventId: payload.eventId,
      summary: `Pedido ${order.orderNumber ?? "?"}${order.customerOrderNumber ? ` (${order.customerOrderNumber})` : ""}: ${order.eventType ?? payload.event ?? "atualização"}${order.lines?.[0]?.lineStatus ? `, ${order.lines[0].lineStatus}` : ""}`,
    }]);
  }
  return NextResponse.json({ ok: true });
}
