import { chmod, mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import type { ContactInput } from "@/lib/contact";
import type { CloudActivation } from "@/lib/store/cloud-order.mjs";
import type { TrialResult } from "@/lib/whatsapp/sales-trial";

/**
 * Armazenamento simples em arquivos JSON, fora da pasta do app, para sobreviver aos deploys.
 * STORE_DATA_DIR define a pasta; o padrão é ~/creativity-loja-dados no servidor.
 */
export function dataDir() {
  return process.env.STORE_DATA_DIR?.trim() || path.join(homedir(), "creativity-loja-dados");
}

const queues = new Map<string, Promise<unknown>>();

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(path.join(dataDir(), file), "utf8")) as T;
  } catch {
    return fallback;
  }
}

/** Lê, altera e grava um arquivo em fila, para dois pedidos ao mesmo tempo não se sobrescreverem. */
function update<T, R>(file: string, fallback: T, change: (current: T) => { next: T; result: R }): Promise<R> {
  const run = (queues.get(file) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const current = await readJson(file, fallback);
    const { next, result } = change(current);
    await mkdir(dataDir(), { recursive: true });
    const target = path.join(dataDir(), file);
    const temp = `${target}.${process.pid}.tmp`;
    await writeFile(temp, JSON.stringify(next, null, 1), "utf8");
    await rename(temp, target);
    return result;
  });
  queues.set(file, run);
  return run;
}

export type QuoteStatus = "novo" | "em_andamento" | "fechado" | "perdido";
export const quoteStatusLabel: Record<QuoteStatus, string> = { novo: "Novo", em_andamento: "Em andamento", fechado: "Fechado", perdido: "Perdido" };

export type QuoteLine = {
  sku: string;
  name: string;
  quantity: number;
  /** Preço que o cliente viu no site. */
  shownPrice: number | null;
  /** Preço de venda e custo recalculados no servidor no momento do pedido. */
  price: number | null;
  cost: number | null;
  inStock?: boolean;
};

export type QuoteRecord = {
  id: string;
  number: string;
  createdAt: string;
  status: QuoteStatus;
  channel: string;
  state?: string;
  customer: { name: string; company: string; cnpj: string; email: string; phone?: string; city?: string; notes?: string };
  endUser?: { company: string; cnpj?: string; contact?: string; email?: string };
  lines: QuoteLine[];
  internalNote?: string;
  /** Quando foi marcado como fechado. */
  closedAt?: string;
  /** Dados para ativar as assinaturas de nuvem (conta Microsoft, endereço, aceite do contrato). */
  cloud?: CloudActivation;
  /** Andamento do pedido na Ingram Cloud. */
  cloudOrder?: CloudOrderState;
};

export type CloudOrderState = {
  customerId?: string;
  customerStatus?: string;
  orderId?: string;
  orderStatus?: string;
  /** Total da estimativa da Ingram, na moeda que ela devolve. */
  estimate?: { total: number; currency: string; at: string };
  sentAt?: string;
  checkedAt?: string;
  lastError?: string;
  log: { at: string; text: string }[];
};

export function quoteTotals(quote: QuoteRecord) {
  const sale = quote.lines.reduce((sum, line) => sum + (line.price ?? 0) * line.quantity, 0);
  const cost = quote.lines.reduce((sum, line) => sum + (line.cost ?? 0) * line.quantity, 0);
  const priced = quote.lines.every((line) => line.cost !== null && line.price !== null);
  return { sale, cost, margin: priced && cost > 0 ? sale - cost : null };
}

const QUOTES = "orcamentos.json";

export async function listQuotes() {
  return (await readJson<QuoteRecord[]>(QUOTES, [])).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getQuote(id: string) {
  return (await readJson<QuoteRecord[]>(QUOTES, [])).find((quote) => quote.id === id);
}

/** Número no formato CR-AAAAMMDD-001, sequencial por dia. */
export function addQuote(input: Omit<QuoteRecord, "id" | "number" | "createdAt" | "status">) {
  return update(QUOTES, [] as QuoteRecord[], (quotes) => {
    const now = new Date();
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(now).replaceAll("-", "");
    const sameDay = quotes.filter((quote) => quote.number.startsWith(`CR-${day}-`)).length;
    const record: QuoteRecord = { ...input, id: crypto.randomUUID(), number: `CR-${day}-${String(sameDay + 1).padStart(3, "0")}`, createdAt: now.toISOString(), status: "novo" };
    return { next: [...quotes, record].slice(-5000), result: record };
  });
}

/** Atualiza o andamento do pedido na Ingram Cloud e guarda o histórico (últimos 30 registros). */
export function updateCloudOrder(id: string, change: Partial<Omit<CloudOrderState, "log">>, logText?: string) {
  return update(QUOTES, [] as QuoteRecord[], (quotes) => ({
    next: quotes.map((quote) => {
      if (quote.id !== id) return quote;
      const previous = quote.cloudOrder ?? { log: [] };
      const log = logText ? [...previous.log, { at: new Date().toISOString(), text: logText.slice(0, 500) }].slice(-30) : previous.log;
      return { ...quote, cloudOrder: { ...previous, ...change, log } };
    }),
    result: undefined,
  }));
}

export function updateQuote(id: string, change: Partial<Pick<QuoteRecord, "status" | "internalNote">>) {
  return update(QUOTES, [] as QuoteRecord[], (quotes) => ({
    next: quotes.map((quote) => {
      if (quote.id !== id) return quote;
      const status = change.status ?? quote.status;
      return { ...quote, ...change, closedAt: status === "fechado" ? quote.closedAt ?? new Date().toISOString() : undefined };
    }),
    result: undefined,
  }));
}

export type ContactStatus = "novo" | "respondido" | "arquivado";
export const contactStatusLabel: Record<ContactStatus, string> = { novo: "Novo", respondido: "Respondido", arquivado: "Arquivado" };

/** Contato enviado pelo formulário do site. */
export type ContactRecord = ContactInput & { id: string; createdAt: string; status: ContactStatus };

const CONTACTS = "contatos.json";

export async function listContacts() {
  return (await readJson<ContactRecord[]>(CONTACTS, [])).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addContact(input: ContactInput) {
  return update(CONTACTS, [] as ContactRecord[], (contacts) => {
    const record: ContactRecord = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString(), status: "novo" };
    return { next: [...contacts, record].slice(-5000), result: record };
  });
}

export function updateContactStatus(id: string, status: ContactStatus) {
  return update(CONTACTS, [] as ContactRecord[], (contacts) => ({ next: contacts.map((contact) => (contact.id === id ? { ...contact, status } : contact)), result: undefined }));
}

export type ProposalLine = { sku: string; vendorPartNumber?: string; name: string; brand?: string; quantity: number; cost: number; price: number };

export type ProposalRecord = {
  /** Código aleatório usado no link público da proposta. */
  id: string;
  createdAt: string;
  ingramQuoteNumber: string;
  title: string;
  customerName?: string;
  validUntil?: string;
  lines: ProposalLine[];
  accepted?: string;
};

const PROPOSALS = "propostas.json";

export async function listProposals() {
  return (await readJson<ProposalRecord[]>(PROPOSALS, [])).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getProposal(id: string) {
  return (await readJson<ProposalRecord[]>(PROPOSALS, [])).find((proposal) => proposal.id === id);
}

export function addProposal(input: Omit<ProposalRecord, "id" | "createdAt">) {
  return update(PROPOSALS, [] as ProposalRecord[], (proposals) => {
    const record: ProposalRecord = { ...input, id: crypto.randomUUID().replaceAll("-", ""), createdAt: new Date().toISOString() };
    return { next: [...proposals, record].slice(-2000), result: record };
  });
}

/** Conversa do WhatsApp atendida pela vendedora automática. */
export type ChatMessage = { id: string; at: string; from: "cliente" | "ia" | "pessoa"; text: string };
export type ChatLead = { name?: string; phone?: string; company?: string; email?: string; need?: string; summary?: string; stage?: string; meeting?: string };
export type ConversationRecord = {
  id: string;
  /** Número do cliente, só dígitos, como a Meta envia. Vazio quando a pessoa esconde o telefone. */
  phone: string;
  /** Identificador do cliente para esta empresa na Meta. */
  userId?: string;
  name?: string;
  createdAt: string;
  updatedAt: string;
  /** "ia": a vendedora automática responde. "pessoa": alguém assumiu e ela fica calada. */
  mode: "ia" | "pessoa";
  messages: ChatMessage[];
  /** Última mensagem do cliente que já teve resposta (ou desistência registrada). */
  answeredId?: string;
  lead?: ChatLead;
  /** Números dos orçamentos criados na conversa. */
  quotes?: string[];
  /** O que a assistente já fez pelas ferramentas. Volta para ela a cada resposta, para não se contradizer. */
  log?: { at: string; text: string }[];
  /** Motivo pelo qual a conversa precisa de uma pessoa. */
  attention?: string;
  lastError?: string;
  /** Mensagens nossas que o WhatsApp não entregou: o cliente nunca as viu. */
  undelivered?: string[];
};

const CHATS = "conversas-whatsapp.json";
const CHAT_DAYS = 365;

export async function listConversations() {
  return (await readJson<ConversationRecord[]>(CHATS, [])).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getConversation(id: string) {
  return (await readJson<ConversationRecord[]>(CHATS, [])).find((chat) => chat.id === id);
}

/** Grava as mensagens recebidas e devolve as conversas que mudaram. Mensagem repetida pela Meta é ignorada. */
export function addIncoming(incoming: { id: string; phone: string; userId?: string; name?: string; text: string; at: string }[]) {
  return update(CHATS, [] as ConversationRecord[], (current) => {
    // Conversas paradas há mais de um ano são apagadas.
    const limit = new Date(Date.now() - CHAT_DAYS * 86_400_000).toISOString();
    const chats = current.filter((chat) => chat.updatedAt > limit);
    const changed = new Set<string>();
    for (const message of incoming) {
      let chat = chats.find((entry) => (message.userId && entry.userId === message.userId) || (message.phone && entry.phone === message.phone));
      if (chat?.messages.some((entry) => entry.id === message.id)) continue;
      if (!chat) {
        chat = { id: crypto.randomUUID(), phone: message.phone, createdAt: message.at, updatedAt: message.at, mode: "ia", messages: [] };
        chats.push(chat);
      }
      chat.phone = message.phone || chat.phone;
      chat.userId = message.userId ?? chat.userId;
      chat.name = message.name ?? chat.name;
      chat.messages = [...chat.messages, { id: message.id, at: message.at, from: "cliente" as const, text: message.text }].slice(-300);
      if (message.at > chat.updatedAt) chat.updatedAt = message.at;
      changed.add(chat.id);
    }
    return { next: chats.slice(-3000), result: [...changed] };
  });
}

export function updateConversation(id: string, change: (chat: ConversationRecord) => Partial<ConversationRecord>) {
  return update(CHATS, [] as ConversationRecord[], (chats) => ({ next: chats.map((chat) => (chat.id === id ? { ...chat, ...change(chat) } : chat)), result: undefined }));
}

export function deleteConversation(id: string) {
  return update(CHATS, [] as ConversationRecord[], (chats) => ({ next: chats.filter((chat) => chat.id !== id), result: undefined }));
}

/** Última prova de vendas da assistente: resultado por cenário e o que ainda está rodando. */
export type TrialRecord = { startedAt?: string; pending: string[]; results: Record<string, TrialResult> };
const TRIAL = "prova-de-vendas.json";
const TRIAL_MINUTES = 20;
const noTrial: TrialRecord = { pending: [], results: {} };

/** Uma prova interrompida (servidor reiniciado) deixa de contar como em andamento depois de 20 minutos. */
const settled = (trial: TrialRecord, now: number) => (trial.startedAt && now - Date.parse(trial.startedAt) < TRIAL_MINUTES * 60_000 ? trial : { ...trial, pending: [] });

export async function getTrial() {
  return settled(await readJson(TRIAL, noTrial), Date.now());
}

/** Reserva os cenários para rodar. Devolve false se já houver uma prova em andamento. */
export function startTrial(names: string[]) {
  return update(TRIAL, noTrial, (current) => {
    const trial = settled(current, Date.now());
    if (trial.pending.length || !names.length) return { next: trial, result: false };
    return { next: { ...trial, startedAt: new Date().toISOString(), pending: names }, result: true };
  });
}

export function saveTrialResult(result: TrialResult) {
  return update(TRIAL, noTrial, (trial) => ({ next: { ...trial, pending: trial.pending.filter((name) => name !== result.name), results: { ...trial.results, [result.name]: result } }, result: undefined }));
}

export type IngramEvent = { receivedAt: string; topic: string; eventId?: string; summary: string };
const EVENTS = "eventos-ingram.json";

export async function listEvents() {
  return (await readJson<IngramEvent[]>(EVENTS, [])).slice(-200).reverse();
}

export function addEvents(events: IngramEvent[]) {
  return update(EVENTS, [] as IngramEvent[], (current) => ({ next: [...current, ...events].slice(-1000), result: undefined }));
}

/** Fotos definidas no painel, por código Ingram. Têm prioridade sobre o Icecat. */
export type ManualImage = { src: string; kind: "upload" | "link"; updatedAt: string };
const IMAGES = "fotos.json";
let imagesCache: { at: number; value: Promise<Record<string, ManualImage>> } | undefined;

export function getManualImages() {
  if (!imagesCache || Date.now() - imagesCache.at > 60_000) imagesCache = { at: Date.now(), value: readJson<Record<string, ManualImage>>(IMAGES, {}) };
  return imagesCache.value;
}

export const imageDir = () => path.join(dataDir(), "fotos");

export async function saveUploadedImage(sku: string, bytes: Buffer, extension: "jpg" | "png" | "webp") {
  await mkdir(imageDir(), { recursive: true });
  const file = `${sku.toUpperCase().replace(/[^A-Z0-9-]/g, "_")}-${Date.now().toString(36)}.${extension}`;
  await writeFile(path.join(imageDir(), file), bytes);
  return setManualImage(sku, { src: `/api/loja/fotos/${file}`, kind: "upload" });
}

export function setManualImage(sku: string, image: Omit<ManualImage, "updatedAt"> | null) {
  imagesCache = undefined;
  return update(IMAGES, {} as Record<string, ManualImage>, (current) => {
    const key = sku.toUpperCase();
    const previous = current[key];
    const next = { ...current };
    if (image) next[key] = { ...image, updatedAt: new Date().toISOString() };
    else delete next[key];
    // Apaga o arquivo antigo quando a foto enviada é trocada ou removida.
    if (previous?.kind === "upload" && previous.src !== image?.src) {
      const old = previous.src.split("/").pop();
      if (old) unlink(path.join(imageDir(), old)).catch(() => undefined);
    }
    return { next, result: next[key] };
  }).finally(() => { imagesCache = undefined; });
}

/** Visitas por dia (horário de Brasília). Só totais: nada que identifique quem visitou. */
export type VisitDay = { visits: number; pages: number; store: number; products: Record<string, number> };
export type Visits = Record<string, VisitDay>;
const VISITS = "visitas.json";
const VISIT_DAYS = 400;
const MAX_PRODUCTS = 500;

export const dayOf = (time: string | number | Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(time));

export const listVisits = () => readJson<Visits>(VISITS, {});

/** first: a página que abriu a visita, e não um clique dentro do site. */
export function addVisit({ path: page, first }: { path: string; first: boolean }, now = Date.now()) {
  const sku = /^\/loja\/produto\/([A-Za-z0-9-]{2,30})$/.exec(page)?.[1].toUpperCase();
  return update(VISITS, {} as Visits, (current) => {
    const key = dayOf(now);
    const day = current[key] ?? { visits: 0, pages: 0, store: 0, products: {} };
    const products = sku && (sku in day.products || Object.keys(day.products).length < MAX_PRODUCTS) ? { ...day.products, [sku]: (day.products[sku] ?? 0) + 1 } : day.products;
    const next = { ...current, [key]: { visits: day.visits + (first ? 1 : 0), pages: day.pages + 1, store: day.store + (/^\/loja(\/|$)/.test(page) ? 1 : 0), products } };
    return { next: Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b)).slice(-VISIT_DAYS)), result: undefined };
  });
}

/** Resumo diário pelo WhatsApp: um por dia, com até 3 tentativas. */
type DailyRecord = { day?: string; tries: number; sentAt?: string };
const DAILY = "resumo-diario.json";
const noDaily: DailyRecord = { tries: 0 };

export const getDaily = () => readJson(DAILY, noDaily);

/** Reserva o envio de hoje. Devolve false se ele já saiu ou se as tentativas acabaram. */
export function claimDaily(day: string) {
  return update(DAILY, noDaily, (current) => {
    const today = current.day === day ? current : { day, tries: 0 };
    if (today.sentAt || today.tries >= 3) return { next: today, result: false };
    return { next: { ...today, tries: today.tries + 1 }, result: true };
  });
}

export const dailySent = () => update(DAILY, noDaily, (current) => ({ next: { ...current, sentAt: new Date().toISOString() }, result: undefined }));

/** Publicações do Instagram: o que saiu, o que foi segurado e o andamento de cada uma. */
export type SocialState = {
  tries: number;
  /** Enquanto estiver no futuro, outra chamada está cuidando desta publicação. */
  busyUntil?: number;
  /** Publicação já preparada na Meta. Guardada para nunca publicar duas vezes. */
  creationId?: string;
  mediaId?: string;
  doneAt?: string;
  held?: string;
  lastError?: string;
  noticed?: boolean;
};
const SOCIAL = "instagram.json";
const SOCIAL_TOKEN = "instagram-acesso.json";
type SocialStates = Record<string, SocialState>;

export const listSocial = () => readJson<SocialStates>(SOCIAL, {});
export const saveSocial = (id: string, change: Partial<SocialState>) =>
  update(SOCIAL, {} as SocialStates, (current) => ({ next: { ...current, [id]: { ...(current[id] ?? { tries: 0 }), ...change } }, result: undefined }));

/** Reserva a publicação por alguns minutos. Devolve undefined se já saiu ou se outra chamada está com ela. */
export function claimSocial(id: string, now: number, holdMs: number) {
  return update(SOCIAL, {} as SocialStates, (current): { next: SocialStates; result: SocialState | undefined } => {
    const state = current[id] ?? { tries: 0 };
    if (state.doneAt || (state.busyUntil ?? 0) > now) return { next: current, result: undefined };
    const next = { ...state, busyUntil: now + holdMs };
    return { next: { ...current, [id]: next }, result: next };
  });
}

/** Acesso ao Instagram renovado pelo site. `seed` identifica o valor cadastrado na Hostinger que deu origem a ele. */
export type SocialToken = { seed: string; token: string; refreshedAt: number };
export const getSocialToken = () => readJson<SocialToken | null>(SOCIAL_TOKEN, null);
export const saveSocialToken = async (value: SocialToken) => {
  await update<SocialToken | null, undefined>(SOCIAL_TOKEN, null, () => ({ next: value, result: undefined }));
  await chmod(path.join(dataDir(), SOCIAL_TOKEN), 0o600).catch(() => undefined);
};
