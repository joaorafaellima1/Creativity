import { createHmac, timingSafeEqual } from "node:crypto";

/** API oficial do WhatsApp (Cloud API da Meta): configuração, assinatura, leitura dos avisos e envio. */
type Env = Record<string, string | undefined>;
export type WhatsappConfig = { token: string; phoneNumberId: string; version: string };

export function whatsappConfig(env: Env = process.env): WhatsappConfig | undefined {
  const token = env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  return token && phoneNumberId ? { token, phoneNumberId, version: env.WHATSAPP_API_VERSION?.trim() || "v27.0" } : undefined;
}

/** A Meta assina o corpo com HMAC-SHA256 usando a chave secreta do aplicativo. */
export function validMetaSignature(header: string | null, secret: string, raw: Buffer) {
  if (!header?.startsWith("sha256=")) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const received = Buffer.from(header.slice(7));
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export const sameSecret = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

/** Quem usa nome de usuário no WhatsApp pode esconder o telefone: aí a Meta manda só o `userId` e `phone` fica vazio. */
export type Contact = { phone: string; userId?: string };
export type Incoming = Contact & { id: string; name?: string; text: string; at: string };
export type DeliveryFailure = Contact & { code: string; id?: string };

type RawMessage = {
  id?: string; from?: string; from_user_id?: string; timestamp?: string; type?: string;
  text?: { body?: string };
  button?: { text?: string };
  interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } };
  image?: { caption?: string }; video?: { caption?: string }; document?: { caption?: string; filename?: string };
};
type RawValue = {
  metadata?: { phone_number_id?: string };
  contacts?: { wa_id?: string; user_id?: string; profile?: { name?: string } }[];
  messages?: RawMessage[];
  statuses?: { id?: string; status?: string; recipient_id?: string; recipient_user_id?: string; errors?: { code?: number }[] }[];
};

const mediaLabel: Record<string, string> = { audio: "áudio", image: "imagem", video: "vídeo", document: "documento", sticker: "figurinha", location: "localização", contacts: "contato" };

function messageText(message: RawMessage) {
  if (message.type === "text") return message.text?.body ?? "";
  if (message.type === "button") return message.button?.text ?? "";
  if (message.type === "interactive") return message.interactive?.button_reply?.title ?? message.interactive?.list_reply?.title ?? "";
  const label = mediaLabel[message.type ?? ""];
  if (!label) return "";
  const caption = message.image?.caption ?? message.video?.caption ?? message.document?.caption ?? message.document?.filename;
  return `[O cliente enviou ${label}, que não pode ser aberto aqui]${caption ? ` ${caption}` : ""}`;
}

const digits = (value?: string) => String(value ?? "").replace(/\D/g, "");
export const sameContact = (a: Contact, b: Contact) => Boolean((a.userId && a.userId === b.userId) || (a.phone && a.phone === b.phone));

/** Lê o aviso da Meta. Só aceita eventos do número configurado. */
export function parseWebhook(payload: unknown, phoneNumberId: string) {
  const messages: Incoming[] = [];
  const failures: DeliveryFailure[] = [];
  const entries = (payload as { entry?: { changes?: { field?: string; value?: RawValue }[] }[] } | null)?.entry;
  for (const change of (Array.isArray(entries) ? entries : []).flatMap((entry) => entry?.changes ?? [])) {
    const value = change?.value;
    if (change?.field !== "messages" || value?.metadata?.phone_number_id !== phoneNumberId) continue;
    for (const message of value.messages ?? []) {
      const phone = digits(message.from);
      const userId = message.from_user_id || undefined;
      const text = messageText(message).trim().slice(0, 4000);
      if (!message.id || !(phone || userId) || !text) continue;
      const seconds = Number(message.timestamp);
      messages.push({
        id: message.id,
        phone,
        ...(userId ? { userId } : {}),
        name: value.contacts?.find((contact) => (phone && digits(contact.wa_id) === phone) || (userId && contact.user_id === userId))?.profile?.name?.replace(/\p{Cc}+/gu, " ").trim().slice(0, 100) || undefined,
        text,
        at: new Date(seconds > 0 ? seconds * 1000 : Date.now()).toISOString(),
      });
    }
    for (const status of value.statuses ?? []) {
      if (status.status !== "failed" || !(status.recipient_id || status.recipient_user_id)) continue;
      failures.push({ phone: digits(status.recipient_id), ...(status.recipient_user_id ? { userId: status.recipient_user_id } : {}), code: String(status.errors?.[0]?.code ?? "sem código"), ...(status.id ? { id: status.id } : {}) });
    }
  }
  return { messages, failures };
}

async function call(config: WhatsappConfig, body: Record<string, unknown>) {
  const response = await fetch(`https://graph.facebook.com/${config.version}/${encodeURIComponent(config.phoneNumberId)}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await response.json().catch(() => undefined)) as { messages?: { id?: string }[]; error?: { code?: number } } | undefined;
  // Só o código: a mensagem de erro da Meta pode repetir o telefone do cliente.
  if (!response.ok) throw new Error(`WhatsApp ${response.status} código ${data?.error?.code ?? "?"}`);
  return data;
}

/** A Meta entrega celulares do Brasil sem o nono dígito. Devolve o número com ele, quando falta. */
export const withNinthDigit = (phone: string) => /^55\d{2}[6-9]\d{7}$/.test(phone) ? `${phone.slice(0, 4)}9${phone.slice(4)}` : phone;

/** 131030: fora da lista do número de teste, onde o celular está cadastrado com o nono dígito. Só nesse caso tenta com ele. */
async function withRetry<T>(phone: string, send: (phone: string) => Promise<T>) {
  try {
    return await send(phone);
  } catch (error) {
    const full = withNinthDigit(phone);
    if (full === phone || !(error instanceof Error && error.message.endsWith("código 131030"))) throw error;
    return send(full);
  }
}

/** O limite do WhatsApp é de 4.096 caracteres por mensagem. */
export async function sendText(config: WhatsappConfig, to: Contact, text: string) {
  const data = await withRetry(to.phone, (phone) => call(config, { recipient_type: "individual", ...(phone ? { to: phone } : { recipient: to.userId }), type: "text", text: { body: text.slice(0, 4000), preview_url: false } }));
  return data?.messages?.[0]?.id ?? crypto.randomUUID();
}

/** Modelo aprovado na Meta para avisar a equipe fora da janela de 24 horas. */
export const teamTemplate = { name: "aviso_equipe", language: "pt_BR" };

/** Modelo do resumo diário, com os oito campos de dailyFields. */
export const dailyTemplate = { name: "resumo_diario", language: "pt_BR" };

export async function sendTemplate(config: WhatsappConfig, to: Contact, values: string[], template = teamTemplate) {
  await withRetry(to.phone, (phone) => call(config, { recipient_type: "individual", to: phone, type: "template", template: { name: template.name, language: { code: template.language }, components: [{ type: "body", parameters: values.map((text) => ({ type: "text", text })) }] } }));
}

/** Marca como lida e mostra "digitando". Falha aqui não atrapalha a resposta. */
export async function markReading(config: WhatsappConfig, messageId: string) {
  await call(config, { status: "read", message_id: messageId, typing_indicator: { type: "text" } }).catch(() => undefined);
}
