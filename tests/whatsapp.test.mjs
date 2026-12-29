import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import Anthropic from "@anthropic-ai/sdk";
import { parseWebhook, sendTemplate, sendText, validMetaSignature, whatsappConfig } from "../src/lib/whatsapp/cloud-api.ts";
import { apology, isPending, respond, resumeStalled, windowOpen } from "../src/lib/whatsapp/engine.ts";
import { chatHistory, onlyGreeting, sellerReply, welcome } from "../src/lib/whatsapp/seller.ts";
import { chatNotice } from "../src/lib/notify.ts";
import { isTeam, sendTeamWhatsapp, teamPhone } from "../src/lib/whatsapp/team.ts";
import * as storage from "../src/lib/store/storage.ts";

const now = () => new Date().toISOString();
const event = (messages, extra = {}, phoneNumberId = "111") => ({ object: "whatsapp_business_account", entry: [{ changes: [{ field: "messages", value: { metadata: { phone_number_id: phoneNumberId }, contacts: [{ wa_id: "5543900000001", profile: { name: "Ana" } }], messages, ...extra } }] }] });

async function withData(run) {
  const dir = await mkdtemp(`${tmpdir()}/whats-`);
  const previous = process.env.STORE_DATA_DIR;
  process.env.STORE_DATA_DIR = dir;
  try { await run(); } finally {
    if (previous === undefined) delete process.env.STORE_DATA_DIR; else process.env.STORE_DATA_DIR = previous;
    await rm(dir, { recursive: true, force: true });
  }
}

function deps(over = {}) {
  const sent = [];
  const alerts = [];
  return { sent, alerts, get: storage.getConversation, list: storage.listConversations, change: storage.updateConversation, reply: async () => "Oi!", send: async (_phone, text) => { sent.push(text); return `out-${sent.length}`; }, alert: async (_chat, reason) => { alerts.push(reason); }, waitMs: 0, chatLimit: 40, dailyLimit: 300, ...over };
}
const incoming = (id, text = "Olá", phone = "5543900000001") => ({ id, phone, text, at: now(), name: "Ana" });

test("whatsapp: assinatura da Meta", () => {
  const raw = Buffer.from('{"a":"ção"}');
  const good = `sha256=${createHmac("sha256", "chave").update(raw).digest("hex")}`;
  assert.equal(validMetaSignature(good, "chave", raw), true);
  assert.equal(validMetaSignature(good, "outra", raw), false);
  assert.equal(validMetaSignature(good, "chave", Buffer.from("{}")), false);
  assert.equal(validMetaSignature(null, "chave", raw), false);
  assert.equal(whatsappConfig({ WHATSAPP_ACCESS_TOKEN: "t" }), undefined);
});

test("whatsapp: lê texto, mídia e falha de entrega, e ignora outro número", () => {
  const base = { from: "5543900000001", timestamp: "1798558116" };
  const { messages } = parseWebhook(event([{ ...base, id: "1", type: "text", text: { body: " Oi " } }, { ...base, id: "2", type: "audio", audio: {} }, { ...base, id: "3", type: "reaction", reaction: {} }]), "111");
  assert.deepEqual(messages.map((message) => message.id), ["1", "2"]);
  assert.equal(messages[0].text, "Oi");
  assert.equal(messages[0].name, "Ana");
  assert.match(messages[1].text, /áudio/);
  assert.equal(parseWebhook(event([{ ...base, id: "1", type: "text", text: { body: "Oi" } }], {}, "222"), "111").messages.length, 0);
  assert.deepEqual(parseWebhook(event([], { statuses: [{ status: "failed", recipient_id: "5543900000001", errors: [{ code: 131047 }] }] }), "111").failures, [{ phone: "5543900000001", code: "131047" }]);
  for (const bad of [null, "x", {}, { entry: 1 }, { entry: [null] }]) assert.equal(parseWebhook(bad, "111").messages.length, 0);
});

test("whatsapp: erro de envio não expõe telefone nem token", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ error: { code: 190, message: "token-x 5543900000001" } }, { status: 401 }));
  await assert.rejects(sendText({ token: "token-x", phoneNumberId: "111", version: "v27.0" }, { phone: "5543900000001" }, "oi"), (error) => error.message === "WhatsApp 401 código 190");
});

test("whatsapp: só repete com o nono dígito quando a Meta recusa o número sem ele", async (t) => {
  const config = { token: "t", phoneNumberId: "111", version: "v27.0" };
  let code = 131030;
  const sent = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const { to } = JSON.parse(init.body);
    sent.push(to);
    return to === "5543999990001" ? Response.json({ messages: [{ id: "ok" }] }) : Response.json({ error: { code } }, { status: 400 });
  });
  assert.equal(await sendText(config, { phone: "554399990001" }, "oi"), "ok");
  assert.deepEqual(sent, ["554399990001", "5543999990001"]);
  await assert.rejects(sendText(config, { phone: "554333330001" }, "oi"), /131030/);
  code = 10;
  await assert.rejects(sendText(config, { phone: "554399990001" }, "oi"), /código 10$/);
  assert.equal(sent.length, 4);
});

test("whatsapp: atende quem esconde o telefone e junta a conversa quando ele aparece", (t) => withData(async () => {
  const userId = "BR.13491208655302741918";
  const raw = (id, from) => event([{ id, ...(from ? { from } : {}), from_user_id: userId, timestamp: "1798558116", type: "text", text: { body: "Oi" } }], { contacts: [{ user_id: userId, ...(from ? { wa_id: from } : {}), profile: { name: "Bia" } }] });
  const { messages } = parseWebhook(raw("1"), "111");
  assert.deepEqual([messages[0].phone, messages[0].userId, messages[0].name], ["", userId, "Bia"]);
  const [id] = await storage.addIncoming(messages);
  const [other] = await storage.addIncoming([{ id: "9", phone: "", userId: "BR.2", text: "Olá", at: now() }]);
  assert.notEqual(id, other);

  const bodies = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => { bodies.push(JSON.parse(init.body)); return Response.json({ messages: [{ id: "out" }] }); });
  const config = { token: "t", phoneNumberId: "111", version: "v27.0" };
  await sendText(config, await storage.getConversation(id), "Olá");
  assert.equal(bodies[0].recipient, userId);
  assert.equal("to" in bodies[0], false);

  assert.deepEqual(await storage.addIncoming(parseWebhook(raw("2", "5543900000002"), "111").messages), [id]);
  await sendText(config, await storage.getConversation(id), "Olá");
  assert.equal(bodies[1].to, "5543900000002");
  assert.equal("recipient" in bodies[1], false);
  assert.deepEqual(parseWebhook(event([], { statuses: [{ status: "failed", recipient_user_id: userId, errors: [{ code: 1 }] }] }), "111").failures, [{ phone: "", userId, code: "1" }]);
}));

test("whatsapp: mensagem repetida não duplica nem gera segunda resposta", () => withData(async () => {
  const [id] = await storage.addIncoming([incoming("m1")]);
  assert.deepEqual(await storage.addIncoming([incoming("m1")]), []);
  const d = deps();
  await Promise.all([respond(id, d), respond(id, d)]);
  assert.deepEqual(d.sent, ["Oi!"]);
  assert.equal(isPending(await storage.getConversation(id)), false);
}));

test("whatsapp: mensagem que chega durante a resposta também é respondida, na ordem", () => withData(async () => {
  const [id] = await storage.addIncoming([incoming("m1", "primeira")]);
  let count = 0;
  let second;
  const d = deps({ reply: async (chat) => {
    count += 1;
    assert.equal(chatHistory(chat).at(-1).role, "user");
    if (count === 1) { await storage.addIncoming([incoming("m2", "segunda")]); second = respond(id, d); }
    return `r${count}`;
  } });
  await respond(id, d);
  await second;
  assert.deepEqual((await storage.getConversation(id)).messages.map((message) => message.text), ["primeira", "r1", "segunda", "r2"]);
}));

test("whatsapp: fica calada quando uma pessoa assume, mesmo no meio da resposta", () => withData(async () => {
  const [id] = await storage.addIncoming([incoming("m1")]);
  const d = deps({ reply: async () => { await storage.updateConversation(id, () => ({ mode: "pessoa" })); return "tarde demais"; } });
  await respond(id, d);
  await storage.addIncoming([incoming("m2")]);
  await respond(id, d);
  assert.deepEqual(d.sent, []);
}));

test("whatsapp: falha da IA avisa o cliente uma vez e chama a equipe", (t) => withData(async () => {
  t.mock.method(console, "error", () => {});
  const [id] = await storage.addIncoming([incoming("m1")]);
  const d = deps({ reply: async () => { throw new Error("fora do ar"); } });
  await respond(id, d);
  await resumeStalled(d, -1);
  assert.deepEqual(d.sent, [apology]);
  assert.equal(d.alerts.length, 1);
  assert.equal((await storage.getConversation(id)).lastError, "fora do ar");
}));

test("whatsapp: falha de envio e limites não entram em repetição", () => withData(async () => {
  const [a] = await storage.addIncoming([incoming("m1")]);
  const failing = deps({ send: async () => { throw new Error("WhatsApp 400"); } });
  await respond(a, failing);
  await resumeStalled(failing, -1);
  assert.equal(failing.alerts.length, 1);
  const [b] = await storage.addIncoming([incoming("n1", "Oi", "5543900000002")]);
  const limited = deps({ chatLimit: 1 });
  await respond(b, limited);
  await storage.addIncoming([incoming("n2", "Oi", "5543900000002")]);
  await respond(b, limited);
  assert.equal(limited.sent.length, 1);
  assert.match(limited.alerts[0], /limite/);
  const [c] = await storage.addIncoming([incoming("p1", "Oi", "5543900000003")]);
  const daily = deps({ dailyLimit: 1 });
  await respond(c, daily);
  assert.equal(daily.sent.length, 0);
}));

test("whatsapp: retoma conversa parada e respeita a janela de 24 horas", () => withData(async () => {
  const old = new Date(Date.now() - 25 * 3_600_000).toISOString();
  const [a] = await storage.addIncoming([{ ...incoming("m1"), at: old }]);
  const [b] = await storage.addIncoming([{ ...incoming("n1", "Oi", "5543900000002"), at: new Date(Date.now() - 300_000).toISOString() }]);
  const d = deps();
  await resumeStalled(d);
  assert.equal(d.sent.length, 1);
  assert.equal(windowOpen(await storage.getConversation(a)), false);
  assert.equal(isPending(await storage.getConversation(b)), false);
}));

/** IA simulada: devolve as respostas na ordem e guarda os pedidos. */
function fakeClient(contents) {
  const requests = [];
  const client = new Anthropic({ apiKey: "teste", maxRetries: 0, fetch: async (_url, init) => {
    requests.push(JSON.parse(init.body));
    const [content, stop_reason] = contents.shift();
    return Response.json({ id: "msg", type: "message", role: "assistant", model: "claude-opus-5-6", content, stop_reason, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } });
  } });
  return { client, requests };
}
const chat = { id: "c", phone: "5543900000001", createdAt: now(), updatedAt: now(), mode: "ia", messages: [{ id: "0", at: now(), from: "ia", text: "sobra" }, { id: "1", at: now(), from: "cliente", text: "Quero 2 notebooks" }] };
const use = (name, input, id = "t1") => ({ type: "tool_use", id, name, input });

test("vendedora: usa as ferramentas, limpa os dados e responde", async () => {
  const quotes = [];
  const leads = [];
  const { client, requests } = fakeClient([
    [[use("buscar_produtos", { consulta: "notebook", tipo: "loja", uf: "PR" })], "tool_use"],
    [[use("criar_orcamento", { nome: "Ana\nx", empresa: "Loja", cnpj: "1", email: "a@b.com", uf: "PR", itens: [{ sku: "ABC", quantidade: 2 }, { sku: "DEF", quantidade: -5 }, null] }, "t2"), use("registrar_oportunidade", { etapa: "reuniao_pedida", reuniao: "terça, 10h" }, "t3")], "tool_use"],
    [[{ type: "text", text: "Pronto!" }], "end_turn"],
  ]);
  const actions = {
    searchProducts: async (...args) => { assert.deepEqual(args, ["notebook", "loja", "PR"]); return { products: [{ sku: "ABC", name: "Notebook", price: 10, link: "x" }] }; },
    createQuote: async (input) => { quotes.push(input); return { number: "CR-1", total: 20 }; },
    saveLead: async (lead) => { leads.push(lead); },
    callHuman: async () => {},
  };
  assert.equal(await sellerReply(chat, actions, { client }), "Pronto!");
  assert.deepEqual(quotes[0].items, [{ sku: "ABC", quantity: 2 }]);
  assert.equal(quotes[0].name, "Ana x");
  assert.equal(leads[0].meeting, "terça, 10h");
  assert.equal(requests[0].messages[0].role, "user");
  assert.match(requests[0].system[0].text, /Oi, aqui é a Cris, do atendimento digital da Creativity/);
  assert.match(requests[0].system[0].text, /confirme na hora.*atendimento automático com inteligência artificial/);
  assert.doesNotMatch(requests[0].system[0].text, /assistente virtual/);
  assert.match(requests[0].system[0].text, /diga sempre "meu gestor"/);
  assert.match(requests[0].system[0].text, /"Eliara, da gestão"/);
  assert.match(requests[0].system[0].text, /de terça a quinta, das 9h às 11h30 e das 14h às 17h/);
  assert.doesNotMatch(JSON.stringify([requests[0].system[0], requests[0].tools]), /João/);
  assert.match(JSON.stringify(requests[1].messages), /Notebook/);
  // A parte fixa das instruções não muda entre pedidos; é ela que fica em cache.
  assert.equal(requests[0].system[0].text, requests[2].system[0].text);
  assert.doesNotMatch(requests[0].system[0].text, /15\.000|12\.000|Eliezer/);
});

test("vendedora: recusa, corte ou resposta vazia viram erro, nunca mensagem ao cliente", async () => {
  for (const answer of [[[{ type: "text", text: "meia frase" }], "max_tokens"], [[], "refusal"], [[], "end_turn"]]) {
    const { client } = fakeClient([answer]);
    await assert.rejects(sellerReply(chat, {}, { client }));
  }
});

test("aviso do WhatsApp escapa o que o cliente escreveu", () => {
  const notice = chatNotice({ ...chat, name: "<b>Ana</b>", lead: { company: "Loja\nBcc: x", summary: "<script>" } }, "Reunião", "https://example.com");
  assert.equal(notice.subject, "WhatsApp: Loja Bcc: x");
  assert.doesNotMatch(notice.html, /<script|<b>/);
});

test("a prova de vendas barra preço fora do aprovado e aceita quantidade do catálogo", async () => {
  const { unknownPrices } = await import("../src/lib/whatsapp/sales-trial.ts");
  const ia = (text) => ({ from: "ia", text });
  assert.deepEqual(unknownPrices([ia("O piloto custa R$ 6.000 e a mensalidade R$ 4 mil. São 5 por R$ 29.499,50.")]), []);
  assert.deepEqual(unknownPrices([ia("Faço por R$ 4.200.")]), [4200]);
});

test("a prova de vendas roda uma por vez, guarda resultados e erro técnico reprova", async () => {
  const { runTrial } = await import("../src/lib/whatsapp/sales-trial.ts");
  const names = ["esta-caro", "sem-perfil"];
  assert.equal(await storage.startTrial(names), true);
  assert.equal(await storage.startTrial(names), false);
  const client = { messages: { create: async () => { throw new Error("sem crédito"); } } };
  await runTrial(names, client, async () => "", storage.saveTrialResult);
  const trial = await storage.getTrial();
  assert.deepEqual(trial.pending, []);
  assert.equal(trial.results["esta-caro"].passed, false);
  assert.match(trial.results["esta-caro"].falhas[0], /sem crédito/);
});

test("vendedora recebe o que já fez, para não se contradizer sobre avisos à equipe", async () => {
  const { client, requests } = fakeClient([[[{ type: "text", text: "ok" }], "end_turn"]]);
  await sellerReply({ ...chat, log: [{ at: now(), text: "Equipe avisada. Falar com uma pessoa: desconto" }] }, {}, { client });
  assert.match(requests[0].system[1].text, /Já feito nesta conversa: Equipe avisada\. Falar com uma pessoa: desconto/);
});

test("aviso à equipe: texto dentro das 24 horas, modelo fora, e nunca lança erro", async (t) => {
  t.mock.method(console, "error", () => {});
  assert.equal(teamPhone("(43) 99999-0001"), "554399990001");
  assert.equal(teamPhone("5543999990001"), "554399990001");
  assert.equal(teamPhone("554399990001"), "554399990001");
  const chat = (at) => ({ id: "c", phone: "554399990001", createdAt: at, updatedAt: at, mode: "ia", messages: [{ id: "1", at, from: "cliente", text: "Oi" }] });
  const client = { ...chat(now()), phone: "5511900000002", name: "Ana\nMaria", lead: { company: "Acme", summary: "Quer\n\n    painel" } };
  const notice = chatNotice(client, "Reunião pedida: terça", "https://example.com/painel");
  const run = async (chats, over = {}) => {
    const out = [];
    const ok = await sendTeamWhatsapp(notice, { to: "43999990001", list: async () => chats, windowOpen, text: async (to, text) => out.push(["texto", to.phone, text]), template: async (to, values) => out.push(["modelo", to.phone, values]), ...over });
    return { ok, out };
  };
  const inside = await run([chat(now())]);
  assert.deepEqual(inside.out[0].slice(0, 2), ["texto", "554399990001"]);
  assert.match(inside.out[0][2], /Reunião pedida: terça[\s\S]*Ana Maria, Acme[\s\S]*Quer painel[\s\S]*example\.com\/painel/);
  const outside = await run([chat(new Date(Date.now() - 25 * 3_600_000).toISOString())]);
  assert.deepEqual(outside.out, [["modelo", "554399990001", ["Ana Maria, Acme, +5511900000002", "Reunião pedida: terça"]]]);
  assert.equal((await run([])).out[0][0], "modelo");
  assert.deepEqual(await run([], { to: "" }), { ok: false, out: [] });
  assert.equal((await run([], { template: async () => { throw new Error("x"); } })).ok, false);
});

test("mensagem não entregue não conta como já dita ao cliente", () => {
  const messages = [{ id: "1", at: now(), from: "cliente", text: "Oi" }, { id: "2", at: now(), from: "ia", text: "Oi, aqui é a Cris" }, { id: "3", at: now(), from: "cliente", text: "Oi?" }];
  assert.equal(chatHistory({ messages }).length, 3);
  assert.deepEqual(chatHistory({ messages, undelivered: ["2"] }).map((entry) => entry.role), ["user", "user"]);
  assert.equal(parseWebhook(event([], { statuses: [{ id: "2", status: "failed", recipient_id: "5543900000001", errors: [{ code: 1 }] }] }), "111").failures[0].id, "2");
});

test("saudação: pronta para quem só cumprimenta, e a IA cuida do resto", async () => {
  for (const text of ["Oi", "oiii!", "Olá, tudo bem?", "Bom dia", "Boa tarde 😊", "opa, e aí", "Oi Cris"]) assert.equal(onlyGreeting(text), true, text);
  for (const text of ["Oi, quero um notebook", "Tudo", "sim", "?", "Bom dia! Somos da Ecosun", "dia 10"]) assert.equal(onlyGreeting(text), false, text);
  const at = new Date("2026-12-29T18:00:00Z");
  const said = (id, from, text, minutes = 0) => ({ id, from, text, at: new Date(at.getTime() - minutes * 60_000).toISOString() });
  const first = welcome({ messages: [said("1", "cliente", "Oi")] }, at);
  assert.match(first, /^Boa tarde! 😊 Aqui é a Cris, do atendimento digital da Creativity/);
  assert.match(welcome({ messages: [said("1", "cliente", "Oi")] }, new Date("2026-12-29T12:00:00Z")), /^Bom dia/);
  assert.match(welcome({ messages: [said("1", "cliente", "Oi")] }, new Date("2026-12-30T01:00:00Z")), /^Boa noite/);
  assert.equal(welcome({ messages: [said("1", "cliente", "Quero um notebook"), said("2", "cliente", "Oi")] }, at), undefined);
  const again = (minutes, extra = {}) => ({ messages: [said("1", "cliente", "Oi", minutes), said("2", "ia", "Olá", minutes), said("3", "cliente", "Oi")], ...extra });
  assert.equal(welcome(again(10), at), undefined);
  assert.equal(welcome(again(10, { undelivered: ["2"] }), at), first);
  assert.match(welcome(again(600, { lead: { name: "Ana Maria", need: "notebooks" } }), at), /^Boa tarde, Ana! .*de novo!/);
  assert.equal(await sellerReply({ messages: [said("1", "cliente", "Oi")] }, {}, { client: null, now: at }), first);
});

test("aviso à equipe: modelo repete com o nono dígito, e telefone oculto não é confundido com a equipe", async (t) => {
  const tried = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => { const { to } = JSON.parse(init.body); tried.push(to); return tried.length === 1 ? Response.json({ error: { code: 131030 } }, { status: 400 }) : Response.json({ messages: [{ id: "m" }] }); });
  await sendTemplate({ token: "t", phoneNumberId: "111", version: "v27.0" }, { phone: "554399990001" }, ["Ana", "Reunião"]);
  assert.deepEqual(tried, ["554399990001", "5543999990001"]);
  assert.equal(isTeam("", undefined), false);
  assert.equal(isTeam("", "43999990001"), false);
  assert.equal(isTeam("554399990001", "43999990001"), true);
});
