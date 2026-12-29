import { after, NextResponse } from "next/server";
import { addIncoming, listConversations, updateConversation } from "@/lib/store/storage";
import { parseWebhook, sameContact, sameSecret, validMetaSignature, whatsappConfig } from "@/lib/whatsapp/cloud-api";
import { respond, resumeStalled } from "@/lib/whatsapp/engine";
import { engineDeps } from "@/lib/whatsapp/service";

export const dynamic = "force-dynamic";

/** Conferência do endereço, feita pela Meta ao cadastrar o webhook. */
export function GET(request: Request) {
  const token = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  const query = new URL(request.url).searchParams;
  if (!token) return NextResponse.json({ error: "WhatsApp desativado" }, { status: 404 });
  if (query.get("hub.mode") !== "subscribe" || !sameSecret(query.get("hub.verify_token") ?? "", token)) return NextResponse.json({ error: "Token inválido" }, { status: 403 });
  return new Response(query.get("hub.challenge") ?? "", { headers: { "Content-Type": "text/plain" } });
}

export async function POST(request: Request) {
  const secret = process.env.WHATSAPP_APP_SECRET?.trim();
  const config = whatsappConfig();
  if (!secret || !config) return NextResponse.json({ error: "WhatsApp desativado" }, { status: 404 });
  const raw = Buffer.from(await request.arrayBuffer());
  if (!validMetaSignature(request.headers.get("x-hub-signature-256"), secret, raw)) return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
  let payload: unknown;
  try {
    payload = JSON.parse(raw.toString("utf8"));
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }
  const { messages, failures } = parseWebhook(payload, config.phoneNumberId);
  // Grava antes de responder: se der erro aqui, a Meta envia o aviso de novo.
  const changed = messages.length ? await addIncoming(messages) : [];
  if (failures.length) {
    const chats = await listConversations();
    for (const failure of failures) {
      const chat = chats.find((entry) => sameContact(entry, failure));
      if (chat) await updateConversation(chat.id, () => ({ attention: "Uma mensagem não foi entregue pelo WhatsApp.", lastError: `Entrega: código ${failure.code}` }));
    }
  }
  after(async () => {
    const deps = engineDeps();
    if (!deps) return;
    await Promise.all(changed.map((id) => respond(id, deps)));
    await resumeStalled(deps);
  });
  return NextResponse.json({ ok: true });
}
