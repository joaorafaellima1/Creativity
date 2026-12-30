import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { buildOverview, dailyFields, dailyText } from "../src/lib/store/overview.ts";
import * as storage from "../src/lib/store/storage.ts";
import { isTeam } from "../src/lib/whatsapp/team.ts";

const now = Date.parse("2027-01-10T11:00:00Z");
const team = "43999990000";
const quote = (over) => ({ id: over.number, createdAt: "2027-01-09T15:00:00Z", status: "novo", channel: "site", customer: { name: "Ana", company: "Alfa", cnpj: "", email: "" }, lines: [{ sku: "A1", name: "Item", quantity: 2, shownPrice: 100, price: 100, cost: 80 }], ...over });
const chat = (over) => ({ id: "c1", phone: "554388887777", createdAt: "2027-01-09T15:00:00Z", updatedAt: "2027-01-09T15:00:00Z", mode: "ia", messages: [{ id: "m", at: "2027-01-09T15:00:00Z", from: "cliente", text: "Oi" }], ...over });
const build = (over = {}) => buildOverview({ quotes: [], contacts: [], chats: [], visits: {}, totals: storage.quoteTotals, isTest: (phone) => isTeam(phone, team), dayOf: storage.dayOf, now, ...over });

test("painel: vendas do mês mostram a receita própria ao lado", () => {
  const data = build({ quotes: [
    quote({ number: "1", status: "fechado", createdAt: "2026-12-20T15:00:00Z", closedAt: "2027-01-05T15:00:00Z" }),
    quote({ number: "2", status: "fechado", closedAt: "2026-12-30T15:00:00Z" }),
    quote({ number: "3", status: "fechado", lines: [{ sku: "nuvem-1", name: "Licença", quantity: 1, shownPrice: 50, price: 50, cost: null }] }),
  ] });
  assert.deepEqual(data.sales, { total: 250, count: 2, own: 40, withoutCost: 1 });
});

test("painel: testes da equipe ficam fora dos números e das pendências", () => {
  const data = build({
    chats: [chat({ attention: "Falar com uma pessoa" }), chat({ id: "c2", phone: "554399990000", attention: "Teste" })],
    quotes: [quote({ number: "1", customer: { name: "", company: "Teste", cnpj: "", email: "", phone: "+554399990000" } })],
  });
  assert.equal(data.week.chats, 1);
  const marked = build({ chats: [chat({ test: true, attention: "x", quotes: ["7"] })], quotes: [quote({ number: "7" })] });
  assert.deepEqual([marked.week.chats, marked.week.quotes, marked.pending.length], [0, 0, 0]);
  assert.equal(data.week.quotes, 0);
  assert.deepEqual(data.pending.map((item) => item.href), ["/loja/admin/whatsapp/c1"]);
});

test("painel: orçamento em andamento volta às pendências depois de 3 dias", () => {
  const data = build({ quotes: [quote({ number: "1", status: "em_andamento" }), quote({ number: "2", status: "em_andamento", createdAt: "2027-01-02T15:00:00Z" })] });
  assert.deepEqual(data.pending.map((item) => item.href), ["/loja/admin/orcamentos/2"]);
});

test("painel: sem medição é sem dado; dia medido sem visita é zero", () => {
  assert.equal(build().today.visits, null);
  const day = { visits: 4, pages: 9, store: 5, products: { A1: 3 } };
  const data = build({ visits: { "2027-01-09": day } });
  assert.equal(data.today.visits, 0);
  assert.equal(data.yesterday.visits, 4);
  assert.deepEqual(data.topProducts, [{ sku: "A1", views: 3 }]);
});

test("resumo diário: oito campos em uma linha, sem nome de cliente", () => {
  const data = build({ chats: [chat({ attention: "x" })], quotes: [quote({ number: "1" }), quote({ number: "2" })] });
  const fields = dailyFields(data, storage.dayOf(now));
  assert.deepEqual(fields, ["10/01", "R$ 0,00", "R$ 0,00", "sem dado de", "1", "0", "2", "1 conversa e 2 orçamentos"]);
  assert.ok(fields.every((field) => !/[\n\t]| {2}/.test(field)));
  const text = dailyText(fields, "https://exemplo/loja/admin");
  assert.match(text, /Visitas ao site: sem dado\n/);
  assert.doesNotMatch(text, /Alfa|Ana/);
});

test("visitas e resumo gravados em disco", async () => {
  const dir = await mkdtemp(`${tmpdir()}/inicio-`);
  const previous = process.env.STORE_DATA_DIR;
  process.env.STORE_DATA_DIR = dir;
  try {
    await Promise.all([
      storage.addVisit({ path: "/", first: true }, now),
      storage.addVisit({ path: "/loja/produto/aa48109", first: false }, now),
      storage.addVisit({ path: "/lojas", first: false }, now),
    ]);
    assert.deepEqual(await storage.listVisits(), { "2027-01-10": { visits: 1, pages: 3, store: 1, products: { AA48109: 1 } } });

    assert.equal(await storage.claimDaily("2027-01-10"), true);
    assert.equal(await storage.claimDaily("2027-01-10"), true);
    await storage.dailySent();
    assert.equal(await storage.claimDaily("2027-01-10"), false);
    for (let i = 0; i < 3; i += 1) assert.equal(await storage.claimDaily("2027-01-11"), true);
    assert.equal(await storage.claimDaily("2027-01-11"), false);

    const { id } = await storage.addQuote({ channel: "site", customer: quote({ number: "0" }).customer, lines: [] });
    await storage.updateQuote(id, { status: "fechado" });
    const { closedAt } = await storage.getQuote(id);
    assert.ok(closedAt);
    await storage.updateQuote(id, { internalNote: "ok" });
    assert.equal((await storage.getQuote(id)).closedAt, closedAt);
    await storage.updateQuote(id, { status: "perdido" });
    assert.equal((await storage.getQuote(id)).closedAt, undefined);
  } finally {
    if (previous === undefined) delete process.env.STORE_DATA_DIR; else process.env.STORE_DATA_DIR = previous;
    await rm(dir, { recursive: true, force: true });
  }
});
