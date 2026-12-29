import type { ConversationRecord } from "@/lib/store/storage";

/** Decide quando responder. Não conhece a Meta nem a IA: recebe tudo pronto, para poder ser testado. */
export type EngineDeps = {
  get(id: string): Promise<ConversationRecord | undefined>;
  list(): Promise<ConversationRecord[]>;
  change(id: string, change: (chat: ConversationRecord) => Partial<ConversationRecord>): Promise<void>;
  reply(chat: ConversationRecord): Promise<string>;
  send(chat: ConversationRecord, text: string): Promise<string>;
  reading?(messageId: string): Promise<void>;
  alert(chat: ConversationRecord, reason: string): Promise<unknown>;
  /** Espera curta para juntar mensagens enviadas em sequência. */
  waitMs: number;
  /** Respostas automáticas por conversa e no total, em 24 horas. */
  chatLimit: number;
  dailyLimit: number;
};

const DAY = 86_400_000;
export const apology = "Recebi sua mensagem, mas tive um problema para responder agora. Já avisei a equipe, que vai continuar o atendimento por aqui.";

export const lastClient = (chat: ConversationRecord) => chat.messages.findLast((message) => message.from === "cliente");
/** O WhatsApp só aceita texto livre até 24 horas depois da última mensagem do cliente. */
export const windowOpen = (chat: ConversationRecord, now = Date.now()) => now - Date.parse(lastClient(chat)?.at ?? "1970-01-01") < DAY;
export const isPending = (chat: ConversationRecord) => {
  const last = lastClient(chat);
  return Boolean(last && last.id !== chat.answeredId && chat.mode === "ia" && windowOpen(chat));
};
const automatic = (chat: ConversationRecord, now: number) => chat.messages.filter((message) => message.from === "ia" && now - Date.parse(message.at) < DAY).length;

const running = new Map<string, Promise<void>>();

/** Uma resposta por vez em cada conversa. */
export function respond(id: string, deps: EngineDeps) {
  const run = (running.get(id) ?? Promise.resolve()).then(() => answer(id, deps)).catch((error) => console.error("[whatsapp] conversa não respondida:", error instanceof Error ? error.message : "erro"));
  running.set(id, run);
  void run.finally(() => { if (running.get(id) === run) running.delete(id); });
  return run;
}

/** Retoma conversas que ficaram sem resposta porque o servidor parou no meio. */
export async function resumeStalled(deps: EngineDeps, olderThanMs = 120_000) {
  const now = Date.now();
  const stalled = (await deps.list()).filter((chat) => isPending(chat) && !running.has(chat.id) && now - Date.parse(lastClient(chat)!.at) > olderThanMs);
  await Promise.all(stalled.slice(0, 5).map((chat) => respond(chat.id, deps)));
}

async function answer(id: string, deps: EngineDeps) {
  if (deps.waitMs) await new Promise((resolve) => setTimeout(resolve, deps.waitMs));
  const chat = await deps.get(id);
  if (!chat || !isPending(chat)) return;
  const target = lastClient(chat)!;
  const giveUp = async (reason: string, error?: string) => {
    await deps.change(id, () => ({ answeredId: target.id, attention: reason, lastError: error }));
    await deps.alert(chat, reason);
  };
  const now = Date.now();
  if (automatic(chat, now) >= deps.chatLimit) return giveUp("A conversa passou do limite diário de respostas automáticas.");
  if ((await deps.list()).reduce((sum, entry) => sum + automatic(entry, now), 0) >= deps.dailyLimit) return giveUp("O limite diário de respostas automáticas foi atingido.");
  await deps.reading?.(target.id);

  let text: string;
  let failure: string | undefined;
  try {
    text = await deps.reply(chat);
  } catch (error) {
    failure = error instanceof Error ? error.message.slice(0, 200) : "erro";
    text = apology;
  }
  // Alguém pode ter assumido a conversa enquanto a resposta era escrita.
  if ((await deps.get(id))?.mode !== "ia") return;
  let sentId: string;
  try {
    sentId = await deps.send(chat, text);
  } catch (error) {
    return giveUp("A resposta não foi entregue pelo WhatsApp.", error instanceof Error ? error.message.slice(0, 200) : "erro");
  }
  await deps.change(id, (current) => {
    // A resposta entra logo depois da mensagem respondida; o que chegou depois continua pendente.
    const position = current.messages.findIndex((message) => message.id === target.id) + 1 || current.messages.length;
    const at = new Date().toISOString();
    return {
      messages: [...current.messages.slice(0, position), { id: sentId, at, from: "ia" as const, text }, ...current.messages.slice(position)],
      answeredId: target.id,
      updatedAt: at,
      lastError: failure,
      ...(failure ? { attention: "A assistente não conseguiu responder." } : {}),
    };
  });
  if (failure) {
    console.error("[whatsapp] falha da IA:", failure);
    await deps.alert(chat, "A assistente não conseguiu responder.");
  }
}
