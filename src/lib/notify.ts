import type { ContactInput } from "@/lib/contact";
import type { ConversationRecord, QuoteRecord } from "@/lib/store/storage";

/**
 * Aviso por e-mail pelo Microsoft Graph (aplicativo com client credentials e sendMail).
 * Só funciona com as cinco variáveis NOTIFY_* preenchidas; sem elas, nada é enviado.
 */
type Env = Record<string, string | undefined>;
export type Notice = {
  subject: string; html: string; replyTo?: string;
  /** Versão curta, para o aviso pelo WhatsApp. */
  who: string; reason: string; details?: string; url: string;
};

const emailPattern = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;

export function notifyConfig(env: Env = process.env) {
  const tenant = env.NOTIFY_TENANT_ID?.trim();
  const clientId = env.NOTIFY_CLIENT_ID?.trim();
  const clientSecret = env.NOTIFY_CLIENT_SECRET?.trim();
  const from = env.NOTIFY_FROM?.trim();
  const to = (env.NOTIFY_TO ?? "").split(/[,;]/).map((address) => address.trim()).filter(Boolean);
  return tenant && clientId && clientSecret && from && to.length ? { tenant, clientId, clientSecret, from, to } : undefined;
}

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => entities[char]);

const oneLine = (value: string) => value.replace(/\p{Cc}+/gu, " ").trim();

function table(rows: [string, string | undefined][]) {
  const cells = rows.flatMap(([label, value]) => (value ? [`<tr><td style="padding:4px 12px 4px 0;vertical-align:top"><strong>${escapeHtml(label)}</strong></td><td style="padding:4px 0">${escapeHtml(value).replace(/\r?\n/g, "<br>")}</td></tr>`] : []));
  return `<table>${cells.join("")}</table>`;
}

const panelLink = (url: string) => `<p><a href="${escapeHtml(url)}">Abrir no painel</a></p>`;

export function contactNotice(contact: ContactInput, panelUrl: string): Notice {
  return {
    subject: oneLine(`Novo contato pelo site: ${contact.company}`),
    html: `<p>Novo contato recebido pelo formulário do site.</p>${table([["Nome", contact.name], ["Empresa", contact.company], ["E-mail", contact.email], ["Telefone", contact.phone], ["Interesse", contact.interest], ["Mensagem", contact.challenge]])}${panelLink(panelUrl)}`,
    replyTo: contact.email,
    who: `${contact.name}, ${contact.company}`, reason: "Novo contato pelo site", details: contact.interest, url: panelUrl,
  };
}

/** O custo e a margem não entram no e-mail: ficam só no painel. */
export function quoteNotice(quote: QuoteRecord, panelUrl: string): Notice {
  const { customer } = quote;
  const items = quote.lines.map((line) => `${line.quantity}x ${line.name} (cód. ${line.sku})`).join("\n");
  return {
    subject: oneLine(`Novo orçamento ${quote.number}: ${customer.company}`),
    html: `<p>Novo pedido de orçamento pela loja.</p>${table([["Número", quote.number], ["Empresa", customer.company], ["CNPJ", customer.cnpj], ["Nome", customer.name], ["E-mail", customer.email], ["Telefone", customer.phone], ["Cidade", customer.city], ["Itens", items], ["Observações", customer.notes]])}${panelLink(panelUrl)}`,
    replyTo: customer.email,
    who: `${customer.name}, ${customer.company}`, reason: `Novo orçamento ${quote.number}`, details: quote.lines.map((line) => `${line.quantity}x ${line.name}`).join("; "), url: panelUrl,
  };
}

export function chatNotice(chat: ConversationRecord, reason: string, panelUrl: string): Notice {
  const { lead } = chat;
  return {
    subject: oneLine(`WhatsApp: ${lead?.company || lead?.name || chat.name || chatPhone(chat)}`),
    html: `<p>${escapeHtml(reason)}</p>${table([["Telefone", chatPhone(chat)], ["Nome", lead?.name || chat.name], ["Empresa", lead?.company], ["E-mail", lead?.email], ["Necessidade", lead?.need], ["Reunião pedida", lead?.meeting], ["Resumo", lead?.summary]])}${panelLink(panelUrl)}`,
    who: [lead?.name || chat.name, lead?.company, chatPhone(chat)].filter(Boolean).join(", "), reason, details: lead?.summary || lead?.need, url: panelUrl,
  };
}

/** Telefone para mostrar à equipe. Quem usa nome de usuário no WhatsApp pode esconder o número. */
export const chatPhone = (chat: ConversationRecord) => (chat.phone ? `+${chat.phone}` : chat.lead?.phone ?? "Telefone oculto");

/** Só o código do erro vai para o registro; a resposta completa pode ter dados internos. */
async function failure(step: string, response: Response) {
  const body = (await response.json().catch(() => undefined)) as { error?: string | { code?: string } } | undefined;
  const code = typeof body?.error === "string" ? body.error : body?.error?.code;
  return `${step} ${response.status} ${String(code ?? "").replace(/[^\w.-]/g, "").slice(0, 60)}`.trim();
}

/** Envia o aviso. Nunca lança erro: devolve true só quando o Graph aceitou a mensagem. */
export async function sendNotice(notice: Notice, env: Env = process.env): Promise<boolean> {
  const config = notifyConfig(env);
  if (!config) return false;
  try {
    const login = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(config.tenant)}/oauth2/v2.0/token`, {
      method: "POST",
      body: new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, scope: "https://graph.microsoft.com/.default", grant_type: "client_credentials" }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!login.ok) {
      console.error("[aviso] e-mail não enviado:", await failure("login", login));
      return false;
    }
    const { access_token: token } = (await login.json()) as { access_token?: string };
    const recipient = (address: string) => ({ emailAddress: { address } });
    const sent = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(config.from)}/sendMail`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: {
          subject: notice.subject,
          body: { contentType: "HTML", content: notice.html },
          toRecipients: config.to.map(recipient),
          ...(notice.replyTo && emailPattern.test(notice.replyTo) ? { replyTo: [recipient(notice.replyTo)] } : {}),
        },
        saveToSentItems: false,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!sent.ok) {
      console.error("[aviso] e-mail não enviado:", await failure("envio", sent));
      return false;
    }
    return true;
  } catch (error) {
    // Só o tipo do erro: a mensagem poderia repetir endereço ou credencial.
    console.error("[aviso] e-mail não enviado:", error instanceof Error ? error.name : "erro");
    return false;
  }
}
