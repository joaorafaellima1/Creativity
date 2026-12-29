import Anthropic from "@anthropic-ai/sdk";
import { company } from "@/config/company";
import { isEmail } from "@/lib/contact";
import { chatNotice, quoteNotice, sendNotice, type Notice } from "@/lib/notify";
import { getCatalog, quoteSnapshot } from "@/lib/store/catalog";
import { getCloudCatalog } from "@/lib/store/cloud-catalog";
import { formatCnpj, isValidCnpj, normalizeState } from "@/lib/store/cnpj.mjs";
import { addQuote, getConversation, listConversations, updateConversation, type ConversationRecord } from "@/lib/store/storage";
import { markReading, sendTemplate, sendText, whatsappConfig } from "@/lib/whatsapp/cloud-api";
import { windowOpen, type EngineDeps } from "@/lib/whatsapp/engine";
import { sellerReply, type SellerActions } from "@/lib/whatsapp/seller";
import { sendTeamWhatsapp, teamPhone } from "@/lib/whatsapp/team";

export const panelUrl = (id: string) => `${company.siteUrl}/loja/admin/whatsapp/${id}`;

/** A assistente só responde com WHATSAPP_SELLER=on e as chaves da Meta e da Anthropic preenchidas. */
export const sellerEnabled = () => process.env.WHATSAPP_SELLER?.trim() === "on" && Boolean(whatsappConfig() && process.env.ANTHROPIC_API_KEY?.trim());

/** Avisa a equipe por e-mail e por WhatsApp; cada canal só funciona se estiver configurado. Nunca lança erro. */
export async function notifyTeam(notice: Notice) {
  const config = whatsappConfig();
  await Promise.all([
    sendNotice(notice),
    config && sendTeamWhatsapp(notice, {
      to: process.env.WHATSAPP_NOTIFY_TO,
      list: listConversations,
      windowOpen,
      text: (to, text) => sendText(config, to, text),
      template: (to, values) => sendTemplate(config, to, values),
    }),
  ]);
}

/** Guarda a falha de entrega e avisa a equipe, menos quando quem não recebeu foi a própria equipe. */
export async function recordFailure(chat: ConversationRecord, code: string, messageId?: string) {
  const reason = "Uma mensagem não foi entregue pelo WhatsApp.";
  await updateConversation(chat.id, (current) => ({ attention: reason, lastError: `Entrega: código ${code}`, ...(messageId ? { undelivered: [...new Set([...(current.undelivered ?? []), messageId])].slice(-50) } : {}) }));
  if (teamPhone(chat.phone) !== teamPhone(process.env.WHATSAPP_NOTIFY_TO)) await notifyTeam(chatNotice(chat, reason, panelUrl(chat.id)));
}

const limit = (value: string | undefined, fallback: number) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const done = (chat: ConversationRecord, text: string) => ({ log: [...(chat.log ?? []), { at: new Date().toISOString(), text }].slice(-50) });

async function flag(id: string, reason: string) {
  await updateConversation(id, (chat) => ({ attention: reason, ...done(chat, `Equipe avisada. ${reason}`) }));
  const chat = await getConversation(id);
  if (chat) await notifyTeam(chatNotice(chat, reason, panelUrl(id)));
}

function actionsFor(id: string): SellerActions {
  // Nomes dos itens vistos nesta resposta, para o orçamento não sair só com o código.
  const names = new Map<string, string>();
  return {
    async searchProducts(query, kind, state) {
      if (kind === "nuvem") {
        const result = await getCloudCatalog(query, "", 1);
        return {
          products: result.products.slice(0, 6).map(({ sku, name, price, period, term, minimumQuantity }) => ({ sku, name, price, period, term, minimumQuantity, link: `${company.siteUrl}/loja/nuvem?q=${encodeURIComponent(query)}` })),
          note: result.error ?? (result.configured ? "Preço em reais por licença. A contratação é pelo link." : "Consulta de nuvem indisponível."),
        };
      }
      const uf = normalizeState(state);
      const result = await getCatalog(query, 1, uf);
      if (result.mode !== "live") return { products: [], note: "Consulta da loja indisponível agora." };
      const products = result.products.slice(0, 6);
      for (const product of products) names.set(product.sku.toUpperCase(), product.name);
      return {
        products: products.map(({ sku, name, brand, price }) => ({ sku, name, brand, price, link: `${company.siteUrl}/loja/produto/${encodeURIComponent(sku)}` })),
        note: result.error ?? `Itens com estoque agora. Preço unitário em reais para entrega em ${uf}. Preço vazio é sob consulta.`,
      };
    },
    async createQuote(input) {
      if (!input.name || !input.company) return { error: "Faltam o nome ou a empresa." };
      if (!isValidCnpj(input.cnpj)) return { error: "CNPJ inválido. Peça para o cliente conferir." };
      if (!isEmail(input.email)) return { error: "E-mail inválido. Peça para o cliente conferir." };
      if (normalizeState(input.state) !== input.state.toUpperCase()) return { error: "UF de entrega inválida." };
      if (input.items.some((item) => item.sku.startsWith("nuvem-"))) return { error: "Assinatura de nuvem é contratada em creativity.eti.br/loja/nuvem." };
      const chat = await getConversation(id);
      if (!chat) return { error: "Conversa não encontrada." };
      if ((chat.quotes?.length ?? 0) >= 10) return { error: "Esta conversa já tem muitos orçamentos. Use chamar_pessoa." };
      const state = input.state.toUpperCase();
      const skus = [...new Set(input.items.map((item) => item.sku))];
      const snapshot = await quoteSnapshot(skus, state).catch(() => undefined);
      if (!snapshot) return { error: "Não foi possível conferir os preços agora. Use chamar_pessoa." };
      const missing = skus.filter((sku) => !snapshot.get(sku)?.price);
      if (missing.length) return { error: `Sem preço confirmado para: ${missing.join(", ")}. Busque o item de novo ou use chamar_pessoa.` };
      const lines = input.items.map((item) => {
        const live = snapshot.get(item.sku)!;
        return { sku: item.sku, name: names.get(item.sku.toUpperCase()) ?? item.sku, quantity: item.quantity, shownPrice: live.price, price: live.price, cost: live.cost, inStock: live.inStock };
      });
      const quote = await addQuote({
        channel: "whatsapp-ia",
        state,
        customer: { name: input.name, company: input.company, cnpj: formatCnpj(input.cnpj), email: input.email, phone: chat.phone ? `+${chat.phone}` : chat.lead?.phone },
        lines,
      });
      await updateConversation(id, (current) => ({ quotes: [...(current.quotes ?? []), quote.number], ...done(current, `Orçamento ${quote.number} criado`), lead: { ...current.lead, name: input.name, company: input.company, email: input.email, stage: "orcamento" } }));
      await notifyTeam(quoteNotice(quote, `${company.siteUrl}/loja/admin/orcamentos/${quote.id}`));
      return { number: quote.number, total: Math.round(lines.reduce((sum, line) => sum + line.price! * line.quantity, 0) * 100) / 100 };
    },
    async saveLead(lead) {
      const before = (await getConversation(id))?.lead;
      const known = Object.fromEntries(Object.entries(lead).filter(([, value]) => value));
      await updateConversation(id, (current) => ({ lead: { ...current.lead, ...known } }));
      if (lead.meeting && lead.meeting !== before?.meeting) await flag(id, `Reunião pedida: ${lead.meeting}`);
    },
    callHuman: (reason) => flag(id, `Falar com uma pessoa: ${reason}`),
  };
}

export function engineDeps(): EngineDeps | undefined {
  const config = whatsappConfig();
  if (!config || !sellerEnabled()) return undefined;
  const client = new Anthropic({ timeout: 60_000, maxRetries: 1 });
  return {
    get: getConversation,
    list: listConversations,
    change: updateConversation,
    reply: (chat: ConversationRecord) => sellerReply(chat, actionsFor(chat.id), { client, model: process.env.WHATSAPP_MODEL?.trim() }),
    send: (chat, text) => sendText(config, chat, text),
    reading: (messageId) => markReading(config, messageId),
    alert: (chat, reason) => notifyTeam(chatNotice(chat, reason, panelUrl(chat.id))),
    waitMs: 4_000,
    chatLimit: limit(process.env.WHATSAPP_CHAT_LIMIT, 40),
    dailyLimit: limit(process.env.WHATSAPP_DAILY_LIMIT, 300),
  };
}
