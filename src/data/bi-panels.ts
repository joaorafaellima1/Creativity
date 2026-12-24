/*
 * Dados fictícios dos painéis de BI do site.
 *
 * Tudo sai da mesma base: uma distribuidora de materiais inventada, com três filiais e
 * 24 meses de histórico. Por isso os números fecham entre as áreas (a receita da Diretoria
 * é a mesma do Comercial e do DRE) e mudam juntos quando o visitante troca filial ou período.
 * Os painéis de agronegócio, indústria e serviços usam bases próprias, também inventadas.
 *
 * Valores em R$ mil, salvo indicação. Nenhum número representa cliente real.
 */

export type Tone = "ok" | "atencao" | "critico";
export type Tag = { tone: Tone; text: string };
export type PanelKpi = { label: string; value: string; delta?: { text: string; good?: boolean }; note: string; spark: number[] };
export type PanelSeries = { name: string; color: "main" | "second" | "third" | "muted"; values: number[] };
export type PanelChart = {
  kind: "columns" | "lines";
  title: string;
  subtitle: string;
  series: PanelSeries[];
  /** Meta por mês, desenhada como traço sobre cada coluna. */
  targets?: { name: string; values: number[] };
  /** Limite fixo, desenhado como linha tracejada. */
  reference?: { name: string; value: number };
  fromZero: boolean;
  format: (value: number) => string;
};
export type PanelBar = { label: string; value: number; offset?: number; target?: number; text: string; tone?: "main" | "minus" | "warn" };
export type PanelBars = { title: string; subtitle: string; targetName?: string; rows: PanelBar[] };
export type PanelCell = string | Tag;
export type PanelTable = { title: string; subtitle: string; columns: Array<{ label: string; numeric?: boolean }>; rows: PanelCell[][] };
export type Panel = { labels: string[]; kpis: PanelKpi[]; chart: PanelChart; bars: PanelBars; table: PanelTable; insight: string };

export const branches = ["Londrina", "Maringá", "Cascavel"] as const;
export const periods = [3, 6, 12] as const;
export type Period = (typeof periods)[number];
/** Índice da filial em `branches` ou `null` para todas. */
export type PanelFilter = { months: Period; branch: number | null };

export const panelAreas = [
  { key: "diretoria", name: "Diretoria", question: "A empresa está melhorando o resultado ou só aumentando o volume?" },
  { key: "comercial", name: "Comercial", question: "Quem está abaixo da meta e quais clientes pararam de comprar?" },
  { key: "financeiro", name: "Financeiro", question: "O que está pressionando o caixa e onde o orçamento estourou?" },
  { key: "estoque", name: "Estoque e Logística", question: "O que vai faltar, o que está parado e o que chega atrasado?" },
  { key: "compras", name: "Compras", question: "O que subiu de preço e onde ainda dá para negociar?" },
  { key: "rh", name: "RH", question: "Onde a rotatividade e as horas extras pesam no custo?" },
  { key: "ti", name: "TI", question: "O que está em risco e quais licenças ninguém usa?" },
] as const;

export type PanelKey = (typeof panelAreas)[number]["key"] | "agronegocio" | "industria" | "servicos";

// ---------------------------------------------------------------- base comum

const HISTORY = 24;
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
// O histórico vai de dez/24 a nov/26; os últimos 12 meses são os que aparecem na tela.
const calendarMonth = (t: number) => (t + 11) % 12;
const monthLabel = (t: number) => `${MONTHS[calendarMonth(t)]}/${24 + Math.floor((t + 11) / 12)}`;
export const updatedAt = "30/11/2026, 06:00";

const range = Array.from({ length: HISTORY }, (_, t) => t);
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const mean = (values: number[]) => sum(values) / values.length;

/** Variação fixa entre -1 e 1: igual no servidor e no navegador. */
function noise(seed: number, t: number) {
  let hash = Math.imul(seed + 1, 374761393) + Math.imul(t + 1, 668265263);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return (((hash ^ (hash >>> 16)) >>> 0) / 4294967295) * 2 - 1;
}

/** Indicador mensal: valor de hoje, mudança em 12 meses e oscilação. */
const metric = (seed: number, today: number, yearChange: number, swing: number) =>
  range.map((t) => today + (yearChange * (t - (HISTORY - 1))) / 12 + swing * noise(seed, t));

const SEASON = [0.9, 0.86, 0.95, 0.97, 1, 0.96, 1, 1.06, 1.07, 1.13, 1.12, 0.98];
const BASE = [2050, 1420, 980];
const GROWTH = [0.09, 0.13, -0.05];

const revenue = BASE.map((base, b) =>
  range.map((t) => base * SEASON[calendarMonth(t)] * (1 + (GROWTH[b] * (t - 12)) / 12) * (1 + 0.035 * noise(b, t))));
const revenueTarget = BASE.map((base) => range.map((t) => 1.035 * base * SEASON[calendarMonth(t)] * (1 + (0.08 * (t - 12)) / 12)));
const margin = [metric(11, 0.291, 0.012, 0.006), metric(12, 0.276, 0.007, 0.006), metric(13, 0.238, -0.021, 0.006)];
const costOfGoods = revenue.map((values, b) => values.map((value, t) => value * (1 - margin[b][t])));
const staffCost = BASE.map((base, b) => range.map((t) => base * 0.11 * (1 + (0.05 * (t - 12)) / 12) * (1 + 0.01 * noise(20 + b, t))));
const freightCost = revenue.map((values, b) => values.map((value, t) => value * ([0.036, 0.038, 0.047][b] + 0.002 * noise(24 + b, t))));
const officeCost = BASE.map((base, b) => range.map((t) => base * 0.044 * (1 + 0.03 * noise(28 + b, t))));

// ---------------------------------------------------------------- formatos

export function number(value: number, digits = 0) {
  const [whole, decimals] = Math.abs(value).toFixed(digits).split(".");
  const text = whole.replace(/\B(?=(\d{3})+$)/g, ".") + (decimals ? `,${decimals}` : "");
  return value < 0 && /[1-9]/.test(text) ? `-${text}` : text;
}
/** Recebe R$ mil. */
export function money(value: number) {
  const size = Math.abs(value);
  return `${value <= -0.5 ? "-" : ""}R$ ${size >= 999.5 ? `${number(size / 1000, 2)} mi` : `${number(size)} mil`}`;
}
const percent = (value: number, digits = 1) => `${number(value * 100, digits)}%`;
const signed = (text: string, value: number) => (value > 0 && /[1-9]/.test(text) ? `+${text}` : text);

/** Variação com sinal; sem cor quando é zero ou quando subir não é bom nem ruim. */
function delta(text: string, value: number, upIsGood: boolean | null = true) {
  const changed = /[1-9]/.test(text);
  return { text: signed(text, value), good: changed && upIsGood !== null ? value > 0 === upIsGood : undefined };
}

// ---------------------------------------------------------------- recorte

function slice({ months, branch }: PanelFilter) {
  const now = range.slice(HISTORY - months);
  const before = now.map((t) => t - 12);
  const units = branch === null ? branches.map((_, b) => b) : [branch];
  /** Soma das filiais escolhidas, mês a mês. */
  const total = (table: number[][], at = now) => at.map((t) => sum(units.map((b) => table[b][t])));
  /** Média ponderada das filiais escolhidas, mês a mês. */
  const weighted = (table: number[][], weight: number[][], at = now) =>
    at.map((t) => sum(units.map((b) => table[b][t] * weight[b][t])) / sum(units.map((b) => weight[b][t])));
  return { now, before, units, total, weighted, labels: now.map(monthLabel), where: branch === null ? "nas três filiais" : `em ${branches[branch]}` };
}

const NOTE = "ante o ano anterior";

function sumKpi(label: string, now: number[], before: number[], format: (value: number) => string, upIsGood: boolean | null = true): PanelKpi {
  const change = sum(now) / sum(before) - 1;
  return { label, value: format(sum(now)), delta: delta(percent(change), change, upIsGood), note: NOTE, spark: now };
}

function rateKpi(label: string, now: number[], before: number[], format: (value: number) => string, unit: "pp" | "dias" | "%", upIsGood = true): PanelKpi {
  const [current, previous] = [mean(now), mean(before)];
  const change = unit === "%" ? current / previous - 1 : current - previous;
  const text = unit === "pp" ? `${number(change * 100, 1)} p.p.` : unit === "%" ? percent(change) : `${number(change, 1)} dias`;
  return { label, value: format(current), delta: delta(text, change, upIsGood), note: NOTE, spark: now };
}

const ratio = (top: number[], bottom: number[]) => top.map((value, i) => value / bottom[i]);
const minus = (...tables: number[][]) => tables[0].map((value, i) => tables.slice(1).reduce((rest, table) => rest - table[i], value));

function targetTag(achieved: number): Tag {
  if (achieved >= 1) return { tone: "ok", text: "Na meta" };
  return achieved >= 0.95 ? { tone: "atencao", text: "Perto da meta" } : { tone: "critico", text: "Abaixo da meta" };
}

// ---------------------------------------------------------------- painéis

function executive(filter: PanelFilter): Panel {
  const { now, before, units, total, labels } = slice(filter);
  const [sales, salesBefore] = [total(revenue), total(revenue, before)];
  const result = (at: number[]) => minus(total(revenue, at), total(costOfGoods, at), total(staffCost, at), total(freightCost, at), total(officeCost, at));
  const gross = (at: number[]) => ratio(minus(total(revenue, at), total(costOfGoods, at)), total(revenue, at));
  const targets = total(revenueTarget);
  const [resultNow, resultBefore] = [result(now), result(before)];

  let rest = sum(sales);
  const steps: PanelBar[] = [{ label: "Receita líquida", value: rest, text: money(rest) }];
  for (const [label, table] of [["Custo das mercadorias", costOfGoods], ["Pessoal", staffCost], ["Logística", freightCost], ["Administrativo", officeCost]] as const) {
    const value = sum(total(table));
    rest -= value;
    steps.push({ label, value, offset: rest, text: `-${money(value)}`, tone: "minus" });
  }
  steps.push({ label: "Resultado operacional", value: rest, text: money(rest) });

  const perBranch = branches.map((name, b) => {
    const at = (table: number[][]) => sum(now.map((t) => table[b][t]));
    const profit = at(revenue) - at(costOfGoods) - at(staffCost) - at(freightCost) - at(officeCost);
    return { name, b, sales: at(revenue), achieved: at(revenue) / at(revenueTarget), gross: 1 - at(costOfGoods) / at(revenue), profit: profit / at(revenue) };
  });
  const shown = perBranch.filter(({ b }) => units.includes(b));
  const worst = [...shown].sort((a, b) => a.profit - b.profit)[0];
  const best = [...shown].sort((a, b) => b.profit - a.profit)[0];

  return {
    labels,
    kpis: [
      sumKpi("Receita líquida", sales, salesBefore, money),
      { label: "Realizado da meta", value: percent(sum(sales) / sum(targets)), note: `meta de ${money(sum(targets))}`, spark: ratio(sales, targets) },
      { ...rateKpi("Margem bruta", gross(now), gross(before), percent, "pp"), value: percent(1 - sum(total(costOfGoods)) / sum(sales)) },
      sumKpi("Resultado operacional", resultNow, resultBefore, money),
    ],
    chart: { kind: "columns", title: "Receita líquida e meta por mês", subtitle: "O traço marca a meta de cada mês", series: [{ name: "Receita", color: "main", values: sales }], targets: { name: "Meta", values: targets }, fromZero: true, format: money },
    bars: { title: "Da receita ao resultado", subtitle: "Para onde foi cada real do período", rows: steps },
    table: {
      title: "Resultado por filial",
      subtitle: "Margens calculadas sobre a receita líquida",
      columns: [{ label: "Filial" }, { label: "Receita", numeric: true }, { label: "Da meta", numeric: true }, { label: "Margem bruta", numeric: true }, { label: "Margem operacional", numeric: true }, { label: "Situação" }],
      rows: shown.map((row) => [row.name, money(row.sales), percent(row.achieved), percent(row.gross), percent(row.profit), targetTag(row.achieved)]),
    },
    insight: shown.length > 1
      ? `${worst.name} fica com ${percent(worst.profit)} de margem operacional, contra ${percent(best.profit)} em ${best.name}. A margem bruta e o frete da filial explicam a maior parte da diferença.`
      : `${worst.name} realizou ${percent(worst.achieved)} da meta e ficou com ${percent(worst.profit)} de margem operacional no período.`,
  };
}

const sellers = [
  { name: "Ana Paula", b: 0, sales: 0.39, plan: 0.35 }, { name: "Bruno", b: 0, sales: 0.34, plan: 0.34 }, { name: "Carla", b: 0, sales: 0.27, plan: 0.31 },
  { name: "Diego", b: 1, sales: 0.56, plan: 0.52 }, { name: "Elaine", b: 1, sales: 0.44, plan: 0.48 },
  { name: "Fábio", b: 2, sales: 0.58, plan: 0.52 }, { name: "Gisele", b: 2, sales: 0.42, plan: 0.48 },
];
const customers = [
  { name: "C-1042 Construtora", b: 0, share: 0.071, margin: 0.243, idle: 6 }, { name: "C-0871 Rede de lojas", b: 0, share: 0.058, margin: 0.164, idle: 3 },
  { name: "C-0655 Condomínios", b: 0, share: 0.031, margin: 0.312, idle: 52 }, { name: "C-1310 Indústria", b: 1, share: 0.083, margin: 0.268, idle: 11 },
  { name: "C-1498 Instaladora", b: 1, share: 0.046, margin: 0.297, idle: 48 }, { name: "C-0933 Revenda", b: 1, share: 0.038, margin: 0.172, idle: 9 },
  { name: "C-0720 Construtora", b: 2, share: 0.094, margin: 0.158, idle: 5 }, { name: "C-1175 Cooperativa", b: 2, share: 0.067, margin: 0.251, idle: 61 },
  { name: "C-1366 Instaladora", b: 2, share: 0.029, margin: 0.284, idle: 14 },
];
const ticket = [metric(31, 4.9, 0.32, 0.12), metric(32, 4.3, 0.25, 0.12), metric(33, 3.6, -0.1, 0.12)];
const orders = revenue.map((values, b) => values.map((value, t) => value / ticket[b][t]));
const conversion = [metric(34, 0.36, 0.024, 0.01), metric(35, 0.33, 0.018, 0.01), metric(36, 0.27, -0.02, 0.01)];

function sales(filter: PanelFilter): Panel {
  const { now, before, units, total, weighted, labels } = slice(filter);
  const current = total(revenue);
  const previous = total(revenue, before);
  const inUnit = <T extends { b: number }>(items: T[]) => items.filter(({ b }) => units.includes(b));
  const at = (table: number[][], b: number) => sum(now.map((t) => table[b][t]));
  const team = inUnit(sellers)
    .map(({ name, b, sales: share, plan }) => ({ name, value: at(revenue, b) * share, target: at(revenueTarget, b) * plan }))
    .sort((a, b) => b.value / b.target - a.value / a.target);
  const top = inUnit(customers).map((row) => ({ ...row, value: at(revenue, row.b) * row.share })).sort((a, b) => b.value - a.value).slice(0, 6);
  const idle = top.filter((row) => row.idle > 45);
  const last = team[team.length - 1];

  return {
    labels,
    kpis: [
      sumKpi("Faturamento", current, previous, money),
      sumKpi("Pedidos faturados", total(orders), total(orders, before), (value) => number(value)),
      { ...rateKpi("Ticket médio", ratio(current, total(orders)), ratio(previous, total(orders, before)), (value) => `R$ ${number(value * 1000)}`, "%"), value: `R$ ${number((sum(current) / sum(total(orders))) * 1000)}` },
      rateKpi("Conversão de propostas", weighted(conversion, orders), weighted(conversion, orders, before), percent, "pp"),
    ],
    chart: { kind: "lines", title: "Faturamento comparado ao ano anterior", subtitle: "Mesmos meses, um ano antes", series: [{ name: "Período atual", color: "main", values: current }, { name: "Ano anterior", color: "muted", values: previous }], fromZero: true, format: money },
    bars: { title: "Meta por vendedor", subtitle: "Percentual realizado; o traço marca a meta", targetName: "Meta", rows: team.map((row) => ({ label: row.name, value: row.value / row.target, target: 1, text: percent(row.value / row.target, 0), tone: row.value / row.target < 0.95 ? "warn" : "main" })) },
    table: {
      title: "Maiores clientes",
      subtitle: "Ordenados pelo faturamento do período",
      columns: [{ label: "Cliente" }, { label: "Filial" }, { label: "Faturamento", numeric: true }, { label: "Margem", numeric: true }, { label: "Última compra", numeric: true }, { label: "Situação" }],
      rows: top.map((row) => [row.name, branches[row.b], money(row.value), percent(row.margin), `há ${row.idle} dias`,
        row.idle > 45 ? { tone: "critico", text: "Parou de comprar" } : row.margin < 0.18 ? { tone: "atencao", text: "Rever preço" } : { tone: "ok", text: "Em dia" }]),
    },
    insight: `${last.name} está com ${percent(last.value / last.target, 0)} da meta.${idle.length ? ` Entre os maiores clientes, ${idle.length === 1 ? "1 está" : `${idle.length} estão`} há mais de 45 dias sem comprar e ${idle.length === 1 ? "representa" : "representam"} ${money(sum(idle.map((row) => row.value)))} do faturamento do período.` : ""}`,
  };
}

const OPENING_CASH = [760, 520, 520];
const cashIn = revenue.map((values, b) => values.map((value, t) => (0.45 * value + 0.55 * (values[t - 1] ?? value)) * (1 - 0.012 * (b + 1))));
const cashOut = revenue.map((values, b) => values.map((value, t) => 0.3 * costOfGoods[b][t] + 0.7 * (costOfGoods[b][t - 1] ?? costOfGoods[b][t]) + staffCost[b][t] + freightCost[b][t] + officeCost[b][t] + value * [0.055, 0.052, 0.034][b]));
const balance = BASE.map((_, b) => range.map((t) => OPENING_CASH[b] + sum(range.slice(0, t + 1).map((u) => cashIn[b][u] - cashOut[b][u]))));
// Carteira a receber: a vencer, 1 a 30, 31 a 60, 61 a 90 e mais de 90 dias.
const AGING = [[0.948, 0.024, 0.012, 0.007, 0.009], [0.939, 0.029, 0.014, 0.008, 0.01], [0.894, 0.045, 0.026, 0.015, 0.02]];
const AGING_LABELS = ["A vencer", "1 a 30 dias", "31 a 60 dias", "61 a 90 dias", "Mais de 90 dias"];
const receivable = revenue.map((values) => values.map((value) => value * 1.32));
const overdue = AGING.map((parts, b) => metric(41 + b, 1 - parts[0], [-0.006, 0.002, 0.024][b], 0.002).map((value, t) => (t === HISTORY - 1 ? 1 - parts[0] : value)));

function finance(filter: PanelFilter): Panel {
  const { before, units, total, weighted, labels } = slice(filter);
  const lastMonth = HISTORY - 1;
  const book = units.map((b) => receivable[b][lastMonth]);
  const aging = AGING_LABELS.map((label, i) => ({ label, value: sum(units.map((b, k) => book[k] * AGING[b][i])) }));
  const late = sum(aging.slice(1).map((row) => row.value)) / sum(book);
  const lateBefore = weighted(overdue, receivable, [lastMonth - 12])[0];
  const [inflow, outflow] = [total(cashIn), total(cashOut)];
  const cash = total(balance);
  const cashBefore = total(balance, before);
  const plan = sum(total(revenueTarget));
  const fixed = sum(units.map((b) => BASE[b])) * filter.months;
  const actual = [revenue, costOfGoods, staffCost, freightCost, officeCost].map((table) => sum(total(table)));
  const budget = [plan, plan * 0.722, fixed * 0.111, plan * 0.036, fixed * 0.0445];
  const names = ["Receita líquida", "Custo das mercadorias", "Pessoal", "Logística", "Administrativo"];
  const profit = (values: number[]) => values[0] - sum(values.slice(1));
  const line = (name: string, planned: number, real: number, isCost: boolean): PanelCell[] => {
    const gap = real / planned - 1;
    const bad = isCost ? gap : -gap;
    return [name, money(planned), money(real), signed(percent(gap), gap), bad > 0.05 ? { tone: "critico", text: "Fora do orçado" } : bad > 0.015 ? { tone: "atencao", text: "Acompanhar" } : { tone: "ok", text: "No orçado" }];
  };
  const overrun = names.slice(1).map((name, i) => ({ name, gap: actual[i + 1] / budget[i + 1] - 1 })).sort((a, b) => b.gap - a.gap)[0];
  const change = cash[cash.length - 1] / cashBefore[cashBefore.length - 1] - 1;

  return {
    labels,
    kpis: [
      { label: "Saldo de caixa", value: money(cash[cash.length - 1]), delta: delta(percent(change), change), note: NOTE, spark: cash },
      { label: "Geração de caixa", value: money(sum(inflow) - sum(outflow)), note: "entradas menos saídas", spark: minus(inflow, outflow) },
      { label: "A receber", value: money(sum(book)), note: "carteira em 30/11", spark: total(receivable) },
      { label: "Carteira vencida", value: percent(late), delta: delta(`${number((late - lateBefore) * 100, 1)} p.p.`, late - lateBefore, false), note: NOTE, spark: weighted(overdue, receivable) },
    ],
    chart: { kind: "columns", title: "Entradas e saídas de caixa", subtitle: "Valores efetivamente recebidos e pagos no mês", series: [{ name: "Entradas", color: "main", values: inflow }, { name: "Saídas", color: "third", values: outflow }], fromZero: true, format: money },
    bars: { title: "Títulos vencidos por atraso", subtitle: `${money(sum(aging.slice(1).map((row) => row.value)))} vencidos em 30/11`, rows: aging.slice(1).map((row, i) => ({ ...row, text: money(row.value), tone: i > 1 ? "warn" : "main" })) },
    table: {
      title: "DRE: orçado e realizado",
      subtitle: "Acumulado do período filtrado",
      columns: [{ label: "Conta" }, { label: "Orçado", numeric: true }, { label: "Realizado", numeric: true }, { label: "Desvio", numeric: true }, { label: "Situação" }],
      rows: [...names.map((name, i) => line(name, budget[i], actual[i], i > 0)), line("Resultado operacional", profit(budget), profit(actual), false)],
    },
    insight: overrun.gap > 0.015
      ? `${overrun.name} ficou ${percent(overrun.gap)} acima do orçado, o maior desvio entre os custos. A carteira vencida está em ${percent(late)}.`
      : `Nenhuma conta de custo passou de 1,5% acima do orçado. A carteira vencida está em ${percent(late)}.`,
  };
}

const CATEGORIES = ["Elétrica", "Hidráulica", "Ferramentas", "Iluminação"];
const CATEGORY_SHARE = [0.38, 0.27, 0.2, 0.15];
const COVERAGE = [[36, 41, 68, 74], [33, 39, 61, 97], [31, 44, 112, 88]];
const TARGET_COVERAGE = 60;
const items = [
  { name: "EL-2041 Cabo flexível 2,5 mm² 100 m", b: 0, stock: 84, daily: 11.2, lead: 12 }, { name: "HD-2075 Registro de esfera 3/4", b: 0, stock: 285, daily: 18, lead: 10 },
  { name: "FR-1530 Furadeira de impacto 650 W", b: 0, stock: 154, daily: 1.1, lead: 20 }, { name: "HD-1187 Tubo PVC 50 mm 6 m", b: 1, stock: 310, daily: 24, lead: 9 },
  { name: "EL-1208 Quadro para 12 disjuntores", b: 1, stock: 22, daily: 3.4, lead: 18 }, { name: "IL-4402 Refletor LED 50 W", b: 1, stock: 640, daily: 4.2, lead: 25 },
  { name: "EL-3310 Disjuntor bipolar 40 A", b: 2, stock: 46, daily: 6.1, lead: 15 }, { name: "HD-3321 Caixa d'água 1.000 L", b: 2, stock: 19, daily: 1.4, lead: 18 },
  { name: "FR-0912 Serra mármore 1.300 W", b: 2, stock: 118, daily: 0.6, lead: 20 },
];
const stockValue = costOfGoods.map((values, b) => values.map((_, t) => {
  const recent = values.slice(Math.max(0, t - 2), t + 1);
  return (mean(recent) / 30) * sum(COVERAGE[b].map((days, c) => days * CATEGORY_SHARE[c])) * (1 + 0.011 * (HISTORY - 1 - t) * [1, 0.8, -0.6][b] + (t < HISTORY - 1 ? 0.02 * noise(57 + b, t) : 0));
}));
const dailyCost = costOfGoods.map((values) => values.map((_, t) => mean(values.slice(Math.max(0, t - 2), t + 1)) / 30));
const stockout = [metric(51, 0.031, -0.009, 0.002), metric(52, 0.038, -0.004, 0.002), metric(53, 0.067, 0.018, 0.003)];
const onTime = [metric(54, 0.968, 0.014, 0.015), metric(55, 0.954, 0.01, 0.017), metric(56, 0.893, -0.026, 0.022)];

function stock(filter: PanelFilter): Panel {
  const { now, before, units, total, weighted, labels, where } = slice(filter);
  const lastMonth = HISTORY - 1;
  const value = total(stockValue);
  const valueBefore = total(stockValue, before);
  const valueChange = value[value.length - 1] / valueBefore[valueBefore.length - 1] - 1;
  const days = (at: number[]) => ratio(total(stockValue, at), total(dailyCost, at));
  const [today, yearAgo] = [days([lastMonth])[0], days([lastMonth - 12])[0]];
  const categories = CATEGORIES.map((label, c) => ({ label, value: sum(units.map((b) => dailyCost[b][lastMonth] * COVERAGE[b][c])) / sum(units.map((b) => dailyCost[b][lastMonth])) }));
  const rank = { critico: 0, atencao: 1, ok: 2 };
  const list = items.filter(({ b }) => units.includes(b)).map((item) => {
    const cover = item.stock / item.daily;
    const tag: Tag = cover < item.lead ? { tone: "critico", text: "Comprar agora" } : cover < item.lead + 7 ? { tone: "atencao", text: "Programar compra" } : { tone: "atencao", text: "Excesso" };
    return { ...item, cover, tag };
  }).sort((a, b) => rank[a.tag.tone] - rank[b.tag.tone] || a.cover - b.cover);
  const missing = list.filter((item) => item.tag.tone === "critico");

  return {
    labels,
    kpis: [
      { label: "Valor em estoque", value: money(value[value.length - 1]), delta: delta(percent(valueChange), valueChange, null), note: NOTE, spark: value },
      { label: "Cobertura média", value: `${number(today)} dias`, delta: delta(`${number(today - yearAgo)} dias`, today - yearAgo, false), note: NOTE, spark: days(now) },
      rateKpi("Itens em ruptura", weighted(stockout, revenue), weighted(stockout, revenue, before), percent, "pp", false),
      rateKpi("Entregas no prazo", weighted(onTime, orders), weighted(onTime, orders, before), percent, "pp"),
    ],
    chart: { kind: "lines", title: "Entregas no prazo", subtitle: "Percentual de pedidos entregues na data combinada", series: [{ name: "No prazo", color: "main", values: weighted(onTime, orders) }], reference: { name: "Meta 95%", value: 0.95 }, fromZero: false, format: percent },
    bars: { title: "Cobertura por categoria", subtitle: `Dias de venda em estoque; o traço marca o limite de ${TARGET_COVERAGE}`, targetName: `Limite de ${TARGET_COVERAGE} dias`, rows: categories.map((row) => ({ ...row, target: TARGET_COVERAGE, text: `${number(row.value)} dias`, tone: row.value > TARGET_COVERAGE ? "warn" : "main" })) },
    table: {
      title: "Itens que pedem decisão",
      subtitle: "Cobertura comparada ao prazo de entrega do fornecedor",
      columns: [{ label: "Item" }, { label: "Filial" }, { label: "Saldo", numeric: true }, { label: "Venda por dia", numeric: true }, { label: "Cobertura", numeric: true }, { label: "Prazo de reposição", numeric: true }, { label: "Ação" }],
      rows: list.slice(0, 6).map((item) => [item.name, branches[item.b], number(item.stock), number(item.daily, 1), `${number(item.cover)} dias`, `${item.lead} dias`, item.tag]),
    },
    insight: `${missing.length} ${missing.length === 1 ? "item acaba" : "itens acabam"} antes da reposição ${where}. ${[...categories].sort((a, b) => b.value - a.value)[0].label} concentra o excesso, com ${number(Math.max(...categories.map((row) => row.value)))} dias de cobertura.`,
  };
}

const purchases = costOfGoods.map((values, b) => values.map((value, t) => value * (1 + 0.05 * noise(60 + b, t))));
const saving = [metric(63, 0.036, 0.008, 0.003), metric(64, 0.031, 0.006, 0.003), metric(65, 0.022, -0.004, 0.003)];
const leadTime = [metric(66, 11.4, -1.6, 0.5), metric(67, 12.1, -0.9, 0.5), metric(68, 15.2, 1.4, 0.6)];
const priceIndex = [
  { name: "Cobre e cabos", color: "main" as const, values: range.map((t) => 100 * (1 + 0.0125 * t) * (1 + 0.009 * noise(71, t))) },
  { name: "PVC", color: "third" as const, values: range.map((t) => 100 * (1 + 0.0035 * t) * (1 + 0.009 * noise(72, t))) },
  { name: "Iluminação LED", color: "second" as const, values: range.map((t) => 100 * (1 - 0.0045 * t) * (1 + 0.007 * noise(73, t))) },
];
const suppliers = [["Fornecedor 01 · cabos", 0.24], ["Fornecedor 02 · tubos", 0.19], ["Fornecedor 03 · ferramentas", 0.14], ["Fornecedor 04 · iluminação", 0.11], ["Demais (38)", 0.32]] as const;
const quotes = [
  { item: "Cabo flexível 2,5 mm² 100 m", last: 214.9, best: 209.5, from: "Fornecedor 01" }, { item: "Tubo PVC 50 mm 6 m", last: 62.4, best: 57.8, from: "Fornecedor 07" },
  { item: "Disjuntor bipolar 40 A", last: 48.7, best: 51.2, from: "Fornecedor 05" }, { item: "Refletor LED 50 W", last: 39.9, best: 33.6, from: "Fornecedor 04" }, { item: "Registro de esfera 3/4", last: 18.6, best: 18.4, from: "Fornecedor 02" },
];

function buying(filter: PanelFilter): Panel {
  const { now, before, total, weighted, labels } = slice(filter);
  const spend = total(purchases);
  const index = priceIndex.map((series) => ({ ...series, values: now.map((t) => (series.values[t] / series.values[now[0]]) * 100) }));
  const rise = index[0].values[index[0].values.length - 1] / 100 - 1;
  const cheaper = [...quotes].sort((a, b) => a.best / a.last - b.best / b.last)[0];
  return {
    labels,
    kpis: [
      sumKpi("Compras no período", spend, total(purchases, before), money, null),
      { label: "Economia negociada", value: money(sum(spend.map((value, i) => value * weighted(saving, purchases)[i]))), note: `${percent(sum(spend.map((value, i) => value * weighted(saving, purchases)[i])) / sum(spend))} do valor comprado`, spark: spend.map((value, i) => value * weighted(saving, purchases)[i]) },
      rateKpi("Prazo médio de entrega", weighted(leadTime, purchases), weighted(leadTime, purchases, before), (value) => `${number(value, 1)} dias`, "dias", false),
      { label: "Quatro maiores fornecedores", value: "68,0%", note: "do valor comprado", spark: [] },
    ],
    chart: { kind: "lines", title: "Evolução do preço de compra", subtitle: "Índice: primeiro mês do período = 100", series: index, fromZero: false, format: (value) => number(value, 1) },
    bars: { title: "Compras por fornecedor", subtitle: "Valor comprado no período", rows: suppliers.map(([label, share]) => ({ label, value: sum(spend) * share, text: money(sum(spend) * share) })) },
    table: {
      title: "Cotações em aberto",
      subtitle: "Negociação central, válida para todas as filiais",
      columns: [{ label: "Item" }, { label: "Último preço", numeric: true }, { label: "Melhor cotação", numeric: true }, { label: "Diferença", numeric: true }, { label: "Fornecedor" }, { label: "Ação" }],
      rows: quotes.map(({ item, last, best, from }) => {
        const gap = best / last - 1;
        return [item, `R$ ${number(last, 2)}`, `R$ ${number(best, 2)}`, signed(percent(gap), gap), from, gap > 0 ? { tone: "critico", text: "Renegociar" } : gap < -0.05 ? { tone: "ok", text: "Fechar compra" } : { tone: "atencao", text: "Negociar mais" }];
      }),
    },
    insight: `Cobre e cabos ${rise >= 0 ? "subiram" : "caíram"} ${percent(Math.abs(rise))} no período. Em ${cheaper.item}, a melhor cotação está ${percent(1 - cheaper.best / cheaper.last)} abaixo do último preço pago.`,
  };
}

const DEPARTMENTS = ["Vendas", "Logística", "Estoque", "Administrativo"];
const PEOPLE = [[18, 14, 9, 11], [13, 9, 6, 5], [9, 7, 5, 3]];
const OVERTIME = [2.1, 8.6, 5.8, 1.4];
const hires = PEOPLE.map((row, b) => range.map((t) => Math.max(0, Math.round(sum(row) * [0.025, 0.028, 0.045][b] + 1.1 * noise(80 + b, t)))));
const exits = PEOPLE.map((row, b) => range.map((t) => Math.max(0, Math.round(sum(row) * [0.022, 0.024, 0.058][b] + 1.1 * noise(84 + b, t)))));
const headcount = PEOPLE.map((row, b) => range.map((t) => sum(row) - sum(range.slice(t + 1).map((u) => hires[b][u] - exits[b][u]))));
const absence = [metric(88, 0.026, -0.003, 0.003), metric(89, 0.029, 0.001, 0.003), metric(90, 0.047, 0.012, 0.004)];
const ABSENCE_BY_DEPARTMENT = [0.8, 1.35, 1.15, 0.6];

function people(filter: PanelFilter): Panel {
  const { now, before, units, total, weighted, labels } = slice(filter);
  const turnover = (at: number[]) => total(hires, at).map((value, i) => (value + total(exits, at)[i]) / 2 / total(headcount, at)[i]);
  const [staff, staffBefore] = [total(headcount), total(headcount, before)];
  const change = staff[staff.length - 1] - staffBefore[staffBefore.length - 1];
  const sectors = DEPARTMENTS.map((name, d) => {
    const count = sum(units.map((b) => PEOPLE[b][d]));
    const hours = sum(units.map((b) => sum(now.map((t) => PEOPLE[b][d] * OVERTIME[d] * [1, 0.95, 1.5][b] * (1 + 0.2 * noise(92 + d + 4 * b, t))))));
    return { name, count, hours, each: hours / count / now.length, absence: mean(weighted(absence, headcount)) * ABSENCE_BY_DEPARTMENT[d] };
  });
  const heavy = [...sectors].sort((a, b) => b.each - a.each)[0];
  return {
    labels,
    kpis: [
      { label: "Colaboradores", value: number(staff[staff.length - 1]), delta: delta(number(change), change, null), note: NOTE, spark: staff },
      rateKpi("Rotatividade mensal", turnover(now), turnover(before), percent, "pp", false),
      rateKpi("Absenteísmo", weighted(absence, headcount), weighted(absence, headcount, before), percent, "pp", false),
      sumKpi("Custo com pessoal", total(staffCost), total(staffCost, before), money, false),
    ],
    chart: { kind: "columns", title: "Admissões e desligamentos", subtitle: "Pessoas por mês", series: [{ name: "Admissões", color: "main", values: total(hires) }, { name: "Desligamentos", color: "third", values: total(exits) }], fromZero: true, format: (value) => number(value) },
    bars: { title: "Horas extras por setor", subtitle: `${number(sum(sectors.map((row) => row.hours)))} horas no período`, rows: sectors.map((row) => ({ label: row.name, value: row.hours, text: `${number(row.hours)} h`, tone: row === heavy ? "warn" : "main" })) },
    table: {
      title: "Situação por setor",
      subtitle: "Médias do período filtrado",
      columns: [{ label: "Setor" }, { label: "Pessoas", numeric: true }, { label: "Hora extra por pessoa/mês", numeric: true }, { label: "Absenteísmo", numeric: true }, { label: "Situação" }],
      rows: sectors.map((row) => [row.name, number(row.count), `${number(row.each, 1)} h`, percent(row.absence), row.each > 8 ? { tone: "critico", text: "Rever escala" } : row.absence > 0.035 || row.each > 5 ? { tone: "atencao", text: "Acompanhar" } : { tone: "ok", text: "Em dia" }]),
    },
    insight: `${heavy.name} faz ${number(heavy.each, 1)} horas extras por pessoa ao mês, o maior número entre os setores, e responde por ${percent(heavy.hours / sum(sectors.map((row) => row.hours)), 0)} do total.`,
  };
}

const tickets = PEOPLE.map((row, b) => range.map((t) => Math.round(sum(row) * [0.95, 0.9, 1.25][b] * (1 + 0.16 * noise(110 + b, t)))));
const solved = tickets.map((values, b) => values.map((value, t) => Math.round(value * (0.985 + 0.05 * noise(114 + b, t)))));
const sla = [metric(117, 0.942, 0.031, 0.01), metric(118, 0.931, 0.027, 0.01), metric(119, 0.874, 0.012, 0.012)];
const uptime = [metric(120, 0.9984, 0.0021, 0.0006), metric(121, 0.9979, 0.0017, 0.0006), metric(122, 0.9931, -0.0008, 0.001)];
const itCost = BASE.map((base, b) => range.map((t) => base * 0.0095 * (1 + (0.06 * (t - 12)) / 12) * (1 + 0.03 * noise(124 + b, t))));
const licenses = [
  { name: "Microsoft 365 Basic", bought: [20, 14, 9], used: [17, 12, 7] }, { name: "Microsoft 365 Standard", bought: [22, 13, 8], used: [21, 13, 8] },
  { name: "Microsoft 365 Premium", bought: [8, 5, 3], used: [8, 4, 3] }, { name: "Power BI Pro", bought: [10, 6, 4], used: [6, 3, 1] },
];

function technology(filter: PanelFilter): Panel {
  const { before, units, total, weighted, labels } = slice(filter);
  const seats = licenses.map(({ name, bought, used }) => ({ name, bought: sum(units.map((b) => bought[b])), used: sum(units.map((b) => used[b])) }));
  const idle = sum(seats.map((row) => row.bought - row.used));
  const worst = [...seats].sort((a, b) => a.used / a.bought - b.used / b.bought)[0];
  return {
    labels,
    kpis: [
      rateKpi("Disponibilidade", weighted(uptime, headcount), weighted(uptime, headcount, before), (value) => percent(value, 2), "pp"),
      sumKpi("Chamados abertos", total(tickets), total(tickets, before), (value) => number(value), false),
      rateKpi("Atendidos no prazo", weighted(sla, tickets), weighted(sla, tickets, before), percent, "pp"),
      sumKpi("Custo de nuvem e licenças", total(itCost), total(itCost, before), money, false),
    ],
    chart: { kind: "columns", title: "Chamados abertos e resolvidos", subtitle: "Quantidade por mês", series: [{ name: "Abertos", color: "third", values: total(tickets) }, { name: "Resolvidos", color: "main", values: total(solved) }], fromZero: true, format: (value) => number(value) },
    bars: { title: "Licenças em uso", subtitle: "Usuários ativos em 30 dias; o traço marca o contratado", targetName: "Contratado", rows: seats.map((row) => ({ label: row.name, value: row.used, target: row.bought, text: `${row.used} de ${row.bought}`, tone: row.used / row.bought < 0.7 ? "warn" : "main" })) },
    table: {
      title: "Sistemas críticos",
      subtitle: "Ambiente central, compartilhado pelas filiais",
      columns: [{ label: "Sistema" }, { label: "Disponibilidade", numeric: true }, { label: "Último backup", numeric: true }, { label: "Teste de restauração", numeric: true }, { label: "Situação" }],
      rows: [
        ["ERP e banco de dados", "99,92%", "30/11, 02:10", "há 21 dias", { tone: "ok", text: "Protegido" }],
        ["Servidor de arquivos", "99,81%", "30/11, 03:45", "há 97 dias", { tone: "atencao", text: "Testar restauração" }],
        ["Portal de pedidos", "99,64%", "30/11, 01:30", "há 34 dias", { tone: "ok", text: "Protegido" }],
        ["Câmeras e acesso", "98,90%", "27/11, 23:00", "sem registro", { tone: "critico", text: "Backup atrasado" }],
      ],
    },
    insight: `${idle} licenças pagas não foram usadas nos últimos 30 dias. ${worst.name} tem o menor uso, com ${percent(worst.used / worst.bought, 0)} das licenças ativas.`,
  };
}

// ---------------------------------------------------------------- painéis por segmento

const AGRO_SEASON = [0.8, 1.05, 0.7, 0.6, 0.75, 0.6, 0.72, 1.22, 1.68, 1.8, 1.23, 0.85];
const AGRO_BASE = [3900, 2850, 3350];
const agroSales = AGRO_BASE.map((base, b) => range.map((t) => base * AGRO_SEASON[calendarMonth(t)] * (1 + ([0.07, 0.03, 0.1][b] * (t - 12)) / 12) * (1 + 0.05 * noise(130 + b, t))));
const agroMargin = [metric(133, 0.188, 0.006, 0.004), metric(134, 0.176, -0.009, 0.004), metric(135, 0.193, 0.011, 0.004)];
const barter = [metric(136, 0.74, 0.05, 0.02), metric(137, 0.61, -0.04, 0.02), metric(138, 0.79, 0.06, 0.02)];
const agroLate = [metric(139, 0.031, -0.004, 0.002), metric(140, 0.052, 0.014, 0.003), metric(141, 0.027, -0.003, 0.002)];
const CROPS = [
  { name: "Soja", share: [0.49, 0.46, 0.56], achieved: [1.03, 0.94, 1.06] }, { name: "Milho", share: [0.24, 0.27, 0.25], achieved: [0.97, 0.9, 1.02] },
  { name: "Trigo", share: [0.13, 0.15, 0.14], achieved: [0.91, 0.88, 0.99] }, { name: "Café", share: [0.14, 0.12, 0.05], achieved: [1.08, 0.96, 0.93] },
];
const lots = [
  { name: "Fungicida 5 L · lote 2411F", b: 0, days: 58, value: 142 }, { name: "Inoculante para soja · lote 0826N", b: 0, days: 33, value: 38 }, { name: "Herbicida 20 L · lote 2502H", b: 1, days: 41, value: 186 },
  { name: "Fertilizante foliar 10 L · lote 2409P", b: 1, days: 87, value: 74 }, { name: "Inseticida 1 L · lote 2412K", b: 2, days: 76, value: 97 }, { name: "Semente de milho · lote 2608M", b: 2, days: 29, value: 121 },
];

function agribusiness(filter: PanelFilter): Panel {
  const { now, before, units, total, weighted, labels } = slice(filter);
  const [current, previous] = [total(agroSales), total(agroSales, before)];
  const crops = CROPS.map(({ name, share, achieved }) => {
    const real = units.map((b) => sum(now.map((t) => agroSales[b][t])) * share[b]);
    return { name, achieved: sum(real) / sum(units.map((b, i) => real[i] / achieved[b])) };
  });
  const list = lots.filter(({ b }) => units.includes(b)).sort((a, b) => a.days - b.days);
  const low = [...crops].sort((a, b) => a.achieved - b.achieved)[0];
  return {
    labels,
    kpis: [
      sumKpi("Vendas de insumos", current, previous, money),
      rateKpi("Margem bruta", weighted(agroMargin, agroSales), weighted(agroMargin, agroSales, before), percent, "pp"),
      rateKpi("Barter entregue", weighted(barter, agroSales), weighted(barter, agroSales, before), percent, "pp"),
      rateKpi("Carteira vencida", weighted(agroLate, agroSales), weighted(agroLate, agroSales, before), percent, "pp", false),
    ],
    chart: { kind: "columns", title: "Vendas no ciclo da safra", subtitle: "Comparadas aos mesmos meses do ciclo anterior", series: [{ name: "Ciclo anterior", color: "muted", values: previous }, { name: "Ciclo atual", color: "main", values: current }], fromZero: true, format: money },
    bars: { title: "Meta por cultura", subtitle: "Percentual realizado; o traço marca a meta", targetName: "Meta", rows: crops.map((row) => ({ label: row.name, value: row.achieved, target: 1, text: percent(row.achieved, 0), tone: row.achieved < 0.95 ? "warn" : "main" })) },
    table: {
      title: "Lotes próximos do vencimento",
      subtitle: "Produtos com até 90 dias de validade",
      columns: [{ label: "Produto e lote" }, { label: "Filial" }, { label: "Validade", numeric: true }, { label: "Valor", numeric: true }, { label: "Ação" }],
      rows: list.map((lot) => [lot.name, branches[lot.b], `${lot.days} dias`, money(lot.value), lot.days <= 45 ? { tone: "critico", text: "Vender primeiro" } : { tone: "atencao", text: "Pôr em campanha" }]),
    },
    insight: `${money(sum(list.map((lot) => lot.value)))} em produtos vencem em até 90 dias. ${low.name} tem o menor avanço, com ${percent(low.achieved, 0)} da meta.`,
  };
}

const LINES = [
  { name: "Linha 1 · corte", b: 0, up: 0.89, speed: 0.92, quality: 0.985, capacity: 410 }, { name: "Linha 2 · montagem", b: 0, up: 0.84, speed: 0.88, quality: 0.972, capacity: 360 },
  { name: "Linha 3 · pintura", b: 1, up: 0.78, speed: 0.86, quality: 0.941, capacity: 330 }, { name: "Linha 4 · montagem", b: 1, up: 0.87, speed: 0.9, quality: 0.979, capacity: 300 },
  { name: "Linha 5 · embalagem", b: 2, up: 0.91, speed: 0.93, quality: 0.99, capacity: 350 }, { name: "Linha 6 · corte", b: 2, up: 0.75, speed: 0.85, quality: 0.968, capacity: 280 },
].map((line, i) => ({ ...line, up: metric(150 + i, line.up, [0.02, 0.03, -0.03, 0.01, 0.02, -0.04][i], 0.012), speed: metric(160 + i, line.speed, 0.012, 0.01), quality: metric(170 + i, line.quality, [0.004, 0.003, -0.012, 0.005, 0.002, -0.004][i], 0.002) }));
const OEE_TARGET = 0.75;
const HOURS = 440;
const STOPS = [["Troca de ferramenta", 0.31], ["Manutenção corretiva", 0.27], ["Falta de material", 0.19], ["Ajuste de qualidade", 0.14], ["Falta de operador", 0.09]] as const;
const unitCost = [metric(180, 18.4, 0.5, 0.2), metric(181, 21.7, 1.6, 0.25), metric(182, 17.9, 0.3, 0.2)];

function industry(filter: PanelFilter): Panel {
  const { now, before, units, weighted, labels } = slice(filter);
  const mine = LINES.filter(({ b }) => units.includes(b));
  const oeeAt = (line: (typeof LINES)[number], t: number) => line.up[t] * line.speed[t] * line.quality[t];
  const capacity = sum(mine.map((line) => line.capacity));
  const made = (at: number[]) => at.map((t) => sum(mine.map((line) => line.capacity * oeeAt(line, t))));
  const scrap = (at: number[]) => at.map((t) => sum(mine.map((line) => line.capacity * (1 - line.quality[t]))) / capacity);
  const output = [0, 1, 2].map((b) => range.map((t) => sum(LINES.filter((line) => line.b === b).map((line) => line.capacity * oeeAt(line, t)))));
  const planned = now.map(() => capacity * OEE_TARGET);
  const stopped = sum(mine.flatMap((line) => now.map((t) => (1 - line.up[t]) * HOURS)));
  const rows = mine.map((line) => {
    const [up, speed, quality] = [line.up, line.speed, line.quality].map((values) => mean(now.map((t) => values[t])));
    return { name: line.name, up, speed, quality, oee: up * speed * quality };
  }).sort((a, b) => a.oee - b.oee);
  const units1000 = (value: number) => `${number(value)} mil un.`;
  return {
    labels,
    kpis: [
      rateKpi("OEE", made(now).map((value) => value / capacity), made(before).map((value) => value / capacity), percent, "pp"),
      sumKpi("Produção boa", made(now), made(before), units1000),
      rateKpi("Refugo", scrap(now), scrap(before), percent, "pp", false),
      rateKpi("Custo por unidade", weighted(unitCost, output), weighted(unitCost, output, before), (value) => `R$ ${number(value, 2)}`, "%", false),
    ],
    chart: { kind: "columns", title: "Produção planejada e realizada", subtitle: "O traço marca o plano do mês", series: [{ name: "Realizada", color: "main", values: made(now) }], targets: { name: "Planejada", values: planned }, fromZero: true, format: units1000 },
    bars: { title: "Por que as linhas pararam", subtitle: `${number(stopped)} horas paradas no período`, rows: STOPS.map(([label, share], i) => ({ label, value: stopped * share, text: `${number(stopped * share)} h`, tone: i < 2 ? "warn" : "main" })) },
    table: {
      title: "OEE por linha",
      subtitle: "Disponibilidade × desempenho × qualidade",
      columns: [{ label: "Linha" }, { label: "Disponibilidade", numeric: true }, { label: "Desempenho", numeric: true }, { label: "Qualidade", numeric: true }, { label: "OEE", numeric: true }, { label: "Situação" }],
      rows: rows.map((row) => [row.name, percent(row.up), percent(row.speed), percent(row.quality), percent(row.oee), row.oee >= OEE_TARGET ? { tone: "ok", text: "Na meta" } : row.oee >= 0.68 ? { tone: "atencao", text: "Acompanhar" } : { tone: "critico", text: "Priorizar" }]),
    },
    insight: `${rows[0].name} tem o menor OEE, com ${percent(rows[0].oee)}. Troca de ferramenta e manutenção corretiva somam ${percent(STOPS[0][1] + STOPS[1][1], 0)} das horas paradas.`,
  };
}

const recurring = [410, 265, 180].map((base, b) => range.map((t) => base * (1 + ([0.14, 0.09, 0.03][b] * (t - 12)) / 12) * (1 + 0.012 * noise(190 + b, t))));
const projects = [170, 120, 70].map((base, b) => range.map((t) => base * (1 + 0.3 * noise(194 + b, t))));
const serviceMargin = [metric(197, 0.372, 0.018, 0.008), metric(198, 0.341, 0.009, 0.008), metric(199, 0.262, -0.031, 0.01)];
const TEAMS = [["Suporte", [0.78, 0.74, 0.66]], ["Projetos", [0.71, 0.69, 0.58]], ["Consultoria", [0.63, 0.66, 0.6]], ["Implantação", [0.75, 0.7, 0.71]]] as const;
const HOUR_COST = 0.078;
const contracts = [
  { name: "CT-118 Suporte mensal", b: 0, fee: 18.5, sold: 160, used: 214 }, { name: "CT-204 Gestão de ambiente", b: 0, fee: 32, sold: 260, used: 241 }, { name: "CT-131 Consultoria", b: 1, fee: 24, sold: 150, used: 163 },
  { name: "CT-176 Suporte mensal", b: 1, fee: 14.2, sold: 120, used: 98 }, { name: "CT-097 Gestão de ambiente", b: 2, fee: 21, sold: 180, used: 239 }, { name: "CT-222 Implantação", b: 2, fee: 16.8, sold: 130, used: 121 },
];

function services(filter: PanelFilter): Panel {
  const { before, units, total, weighted, labels } = slice(filter);
  const income = recurring.map((values, b) => values.map((value, t) => value + projects[b][t]));
  const teams = TEAMS.map(([label, use]) => ({ label, value: sum(units.map((b) => use[b] * sum(PEOPLE[b]))) / sum(units.map((b) => sum(PEOPLE[b]))) }));
  const list = contracts.filter(({ b }) => units.includes(b)).map((row) => ({ ...row, margin: 1 - (row.used * HOUR_COST) / row.fee })).sort((a, b) => a.margin - b.margin);
  const over = list.filter((row) => row.used > row.sold);
  return {
    labels,
    kpis: [
      sumKpi("Receita de serviços", total(income), total(income, before), money),
      { label: "Receita recorrente", value: percent(sum(total(recurring)) / sum(total(income))), note: `${money(sum(total(recurring)))} em contratos`, spark: ratio(total(recurring), total(income)) },
      rateKpi("Margem dos serviços", weighted(serviceMargin, income), weighted(serviceMargin, income, before), percent, "pp"),
      { label: "Horas faturáveis", value: percent(mean(teams.map((team) => team.value))), note: "média das equipes, meta de 70%", spark: [] },
    ],
    chart: { kind: "columns", title: "Receita recorrente e de projetos", subtitle: "Valores faturados por mês", series: [{ name: "Recorrente", color: "main", values: total(recurring) }, { name: "Projetos", color: "third", values: total(projects) }], fromZero: true, format: money },
    bars: { title: "Horas faturáveis por equipe", subtitle: "Percentual das horas; o traço marca a meta de 70%", targetName: "Meta de 70%", rows: teams.map((row) => ({ ...row, target: 0.7, text: percent(row.value, 0), tone: row.value < 0.65 ? "warn" : "main" })) },
    table: {
      title: "Contratos por rentabilidade",
      subtitle: "Valores do último mês, do menos ao mais rentável",
      columns: [{ label: "Contrato" }, { label: "Filial" }, { label: "Mensalidade", numeric: true }, { label: "Horas previstas", numeric: true }, { label: "Horas usadas", numeric: true }, { label: "Margem", numeric: true }, { label: "Ação" }],
      rows: list.map((row) => [row.name, branches[row.b], `R$ ${number(row.fee * 1000)}`, number(row.sold), number(row.used), percent(row.margin), row.margin < 0.2 ? { tone: "critico", text: "Rever contrato" } : row.used > row.sold ? { tone: "atencao", text: "Ajustar escopo" } : { tone: "ok", text: "Em dia" }]),
    },
    insight: `${over.length} ${over.length === 1 ? "contrato consome" : "contratos consomem"} mais horas do que o previsto. O ${list[0].name} ficou com ${percent(list[0].margin)} de margem no último mês.`,
  };
}

const builders: Record<PanelKey, (filter: PanelFilter) => Panel> = {
  diretoria: executive, comercial: sales, financeiro: finance, estoque: stock, compras: buying, rh: people, ti: technology,
  agronegocio: agribusiness, industria: industry, servicos: services,
};

export function buildPanel(key: PanelKey, filter: PanelFilter): Panel {
  return builders[key](filter);
}
