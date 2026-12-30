import type { ConversationRecord } from "@/lib/store/storage";
import type { Notice } from "@/lib/notify";
import type { Contact } from "@/lib/whatsapp/cloud-api";

/** Aviso à equipe pelo próprio WhatsApp da empresa. Recebe tudo pronto, para poder ser testado. */
export type TeamDeps = {
  /** Celular de quem recebe (WHATSAPP_NOTIFY_TO). */
  to: string | undefined;
  list(): Promise<ConversationRecord[]>;
  windowOpen(chat: ConversationRecord): boolean;
  text(to: Contact, text: string): Promise<unknown>;
  template(to: Contact, values: string[]): Promise<unknown>;
};

/** Só dígitos, com 55 e sem o nono dígito: é assim que a Meta identifica o contato. */
export const teamPhone = (value: string | undefined) => {
  const digits = String(value ?? "").replace(/\D/g, "");
  const full = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  return /^55\d{2}9[6-9]\d{7}$/.test(full) ? full.slice(0, 4) + full.slice(5) : full;
};

/** Este contato é o celular da equipe? Sem celular configurado ou com telefone oculto, não. */
export const isTeam = (phone: string, configured: string | undefined) => Boolean(phone && teamPhone(phone) === teamPhone(configured));

/** Conversa vinda do celular da equipe, ou marcada no painel, é teste: aparece no painel, mas não entra nos números. */
export const isTest = (chat: Pick<ConversationRecord, "phone" | "test">) => chat.test === true || isTeam(chat.phone, process.env.WHATSAPP_NOTIFY_TO);

/** A Meta recusa quebra de linha e espaços repetidos nos campos do modelo. */
const field = (value: string, max: number) => value.replace(/[\p{Cc}\s]+/gu, " ").trim().slice(0, max) || "não informado";

/**
 * Texto livre só vale até 24 horas depois da última mensagem de quem recebe; fora disso, vai o modelo aprovado.
 * Nunca lança erro: devolve true só quando a Meta aceitou o envio.
 */
export async function sendTeamWhatsapp({ who, reason, details, url }: Notice, deps: TeamDeps): Promise<boolean> {
  const phone = teamPhone(deps.to);
  if (!phone) return false;
  try {
    const chat = (await deps.list()).find((entry) => teamPhone(entry.phone) === phone);
    if (chat && deps.windowOpen(chat)) {
      await deps.text({ phone }, [`*${field(reason, 300)}*`, `Cliente: ${field(who, 120)}`, ...(details ? [field(details, 600)] : []), "", `Veja e responda no painel: ${url}`].join("\n"));
    } else {
      await deps.template({ phone }, [field(who, 120), field(reason, 300)]);
    }
    return true;
  } catch (error) {
    // Os erros do envio só trazem o código; nada de telefone.
    console.error("[aviso] WhatsApp não enviado:", error instanceof Error ? error.message.slice(0, 100) : "erro");
    return false;
  }
}
