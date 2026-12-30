import type { ContactRecord, ConversationRecord, QuoteRecord, Visits } from "@/lib/store/storage";

/** Junta os números do painel. Recebe tudo pronto, para poder ser testado. */
export type OverviewInput = {
  quotes: QuoteRecord[];
  contacts: ContactRecord[];
  chats: ConversationRecord[];
  visits: Visits;
  totals(quote: QuoteRecord): { sale: number; margin: number | null };
  /** Telefone da equipe: conversa e orçamento de teste não entram nos números. */
  isTest(phone: string): boolean;
  dayOf(time: string | number): string;
  now?: number;
};

export type Pending = { kind: "orcamento" | "conversa" | "contato"; title: string; detail: string; at: string; href: string };
export type Period = { visits: number | null; chats: number; contacts: number; quotes: number };

const DAY = 86_400_000;
/** Orçamento em andamento sem fechar há mais de 3 dias volta para a lista de pendências. */
const STALE_DAYS = 3;

export function buildOverview({ quotes: allQuotes, contacts, chats: allChats, visits, totals, isTest, dayOf, now = Date.now() }: OverviewInput) {
  const testing = (chat: ConversationRecord) => chat.test === true || isTest(chat.phone);
  const chats = allChats.filter((chat) => !testing(chat));
  const testQuotes = new Set(allChats.filter(testing).flatMap((chat) => chat.quotes ?? []));
  const quotes = allQuotes.filter((quote) => !testQuotes.has(quote.number) && !isTest(quote.customer.phone ?? ""));
  const today = dayOf(now);
  const visitsSince = Object.keys(visits).sort()[0] as string | undefined;
  const lastDays = (count: number, skip = 0) => new Set(Array.from({ length: count }, (_, index) => dayOf(now - (index + skip) * DAY)));

  const period = (days: Set<string>): Period => {
    const measured = visitsSince !== undefined && [...days].some((day) => day >= visitsSince);
    return {
      // Sem nenhum dia medido, é "sem dado", e não zero.
      visits: measured ? [...days].reduce((sum, day) => sum + (visits[day]?.visits ?? 0), 0) : null,
      // Conversas em que o cliente escreveu no período.
      chats: chats.filter((chat) => chat.messages.some((message) => message.from === "cliente" && days.has(dayOf(message.at)))).length,
      contacts: contacts.filter((contact) => days.has(dayOf(contact.createdAt))).length,
      quotes: quotes.filter((quote) => days.has(dayOf(quote.createdAt))).length,
    };
  };

  const closed = quotes.filter((quote) => quote.status === "fechado" && dayOf(quote.closedAt ?? quote.createdAt).slice(0, 7) === today.slice(0, 7));
  const margins = closed.map((quote) => totals(quote).margin);
  const open = quotes.filter((quote) => quote.status === "novo" || quote.status === "em_andamento");
  const sum = (list: QuoteRecord[]) => list.reduce((total, quote) => total + totals(quote).sale, 0);

  const pending: Pending[] = [
    ...chats.filter((chat) => chat.attention).map((chat) => ({ kind: "conversa" as const, title: chat.lead?.company || chat.lead?.name || chat.name || "Cliente no WhatsApp", detail: chat.attention!, at: chat.updatedAt, href: `/loja/admin/whatsapp/${chat.id}` })),
    ...open.filter((quote) => quote.status === "novo" || now - Date.parse(quote.createdAt) > STALE_DAYS * DAY).map((quote) => ({ kind: "orcamento" as const, title: quote.customer.company, detail: quote.status === "novo" ? `Orçamento novo ${quote.number}` : `Orçamento ${quote.number} em andamento há mais de ${STALE_DAYS} dias`, at: quote.createdAt, href: `/loja/admin/orcamentos/${quote.id}` })),
    ...contacts.filter((contact) => contact.status === "novo").map((contact) => ({ kind: "contato" as const, title: contact.company || contact.name, detail: contact.interest ? `Contato pelo site: ${contact.interest}` : "Contato pelo site", at: contact.createdAt, href: "/loja/admin/contatos" })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const products = new Map<string, number>();
  for (const day of lastDays(7)) for (const [sku, count] of Object.entries(visits[day]?.products ?? {})) products.set(sku, (products.get(sku) ?? 0) + count);

  return {
    pending,
    sales: {
      total: sum(closed),
      count: closed.length,
      /** Receita própria estimada: venda menos custo. */
      own: margins.reduce<number>((total, margin) => total + (margin ?? 0), 0),
      withoutCost: margins.filter((margin) => margin === null).length,
    },
    open: { total: sum(open), count: open.length },
    today: period(lastDays(1)),
    yesterday: period(lastDays(1, 1)),
    week: period(lastDays(7)),
    month: period(lastDays(30)),
    visitsSince,
    topProducts: [...products].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([sku, views]) => ({ sku, views })),
  };
}

export type Overview = ReturnType<typeof buildOverview>;

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const kinds: Record<Pending["kind"], [string, string]> = { conversa: ["conversa", "conversas"], orcamento: ["orçamento", "orçamentos"], contato: ["contato", "contatos"] };

export function pendingText(pending: Pending[]) {
  const parts = (Object.keys(kinds) as Pending["kind"][]).flatMap((kind) => {
    const count = pending.filter((item) => item.kind === kind).length;
    return count ? [plural(count, ...kinds[kind])] : [];
  });
  return parts.length ? new Intl.ListFormat("pt-BR").format(parts) : "nada";
}

const money = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value).replace(/\s/g, " ");

/** Os oito campos do modelo resumo_diario da Meta, nesta ordem. Sem nome de cliente. */
export function dailyFields(overview: Overview, day: string) {
  const { sales, yesterday } = overview;
  const own = sales.withoutCost ? `${money(sales.own)} (falta o custo de ${plural(sales.withoutCost, "venda", "vendas")})` : money(sales.own);
  return [day.split("-").reverse().slice(0, 2).join("/"), money(sales.total), own, yesterday.visits === null ? "sem dado de" : String(yesterday.visits), String(yesterday.chats), String(yesterday.contacts), String(yesterday.quotes), pendingText(overview.pending)];
}

/** O mesmo resumo em texto livre, para quando a conversa com a equipe está aberta. */
export function dailyText(fields: string[], url: string) {
  const [day, total, own, visits, chats, contacts, quotes, pending] = fields;
  return [`*Resumo da loja, ${day}*`, `Esperando você: *${pending}*`, "", `Vendas no mês: ${total}`, `Receita própria: ${own}`, "", "Ontem:", `Visitas ao site: ${visits.replace(/ de$/, "")}`, `Conversas da Cris: ${chats}`, `Contatos: ${contacts}`, `Orçamentos: ${quotes}`, "", `Ver tudo: ${url}`].join("\n");
}
