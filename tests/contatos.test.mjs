import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { parseContact } from "../src/lib/contact.ts";
import { contactNotice, notifyConfig, quoteNotice, sendNotice } from "../src/lib/notify.ts";
import { createIpLimiter } from "../src/lib/rate-limit.ts";

const valid = { name: " Ana ", company: "Empresa", email: "ana@example.com", phone: "", interest: "", challenge: "Preciso de backup", consent: "aceito", website: "" };
const env = { NOTIFY_TENANT_ID: "tenant", NOTIFY_CLIENT_ID: "app", NOTIFY_CLIENT_SECRET: "segredo-de-teste", NOTIFY_FROM: "site@example.com", NOTIFY_TO: "a@example.com, b@example.com" };

/** Troca o fetch e o console.error durante o teste e devolve o que foi chamado. */
function intercept(t, respond) {
  const calls = [];
  const logs = [];
  t.mock.method(globalThis, "fetch", async (url, init) => { calls.push({ url: String(url), init }); return respond(String(url)); });
  t.mock.method(console, "error", (...args) => { logs.push(args.join(" ")); });
  return { calls, logs };
}

test("contato: valida os campos e guarda só o que é do formulário", () => {
  const result = parseContact({ ...valid, status: "arquivado", extra: "x" });
  assert.equal(result.kind, "ok");
  assert.deepEqual(JSON.parse(JSON.stringify(result.contact)), { name: "Ana", company: "Empresa", email: "ana@example.com", challenge: "Preciso de backup" });
  for (const change of [{ name: " " }, { company: "" }, { email: "ana" }, { email: "ana@example" }, { email: "a@b.com, c@d.com" }, { email: 1 }, { consent: undefined }]) {
    assert.equal(parseContact({ ...valid, ...change }).kind, "invalid", JSON.stringify(change));
  }
  for (const body of [undefined, null, "texto", []]) assert.equal(parseContact(body).kind, "invalid");
  assert.equal(parseContact({ ...valid, website: "http://robo" }).kind, "spam");
  assert.equal(parseContact({ ...valid, name: "Ana\r\nBcc: x" }).contact.name, "Ana Bcc: x");
  assert.equal(parseContact({ ...valid, challenge: "a".repeat(900) }).contact.challenge.length, 600);
});

test("contato: grava, mantém pedidos simultâneos e muda a situação", async () => {
  const dir = await mkdtemp(`${tmpdir()}/contatos-`);
  const previous = process.env.STORE_DATA_DIR;
  process.env.STORE_DATA_DIR = dir;
  try {
    const { addContact, listContacts, updateContactStatus } = await import("../src/lib/store/storage.ts");
    const { contact } = parseContact(valid);
    const saved = await Promise.all(Array.from({ length: 10 }, () => addContact(contact)));
    assert.equal(new Set(saved.map((entry) => entry.id)).size, 10);
    assert.equal((await listContacts()).length, 10);
    await updateContactStatus(saved[3].id, "respondido");
    const file = JSON.parse(await readFile(`${dir}/contatos.json`, "utf8"));
    assert.deepEqual(file.filter((entry) => entry.status === "respondido").map((entry) => entry.id), [saved[3].id]);
    assert.deepEqual(Object.keys(file[0]).sort(), ["challenge", "company", "createdAt", "email", "id", "name", "status"]);
  } finally {
    if (previous === undefined) delete process.env.STORE_DATA_DIR;
    else process.env.STORE_DATA_DIR = previous;
    await rm(dir, { recursive: true, force: true });
  }
});

test("limite por IP separa os endereços", () => {
  const allowed = createIpLimiter(2, 60_000);
  const from = (ip) => new Request("http://localhost", { headers: { "x-forwarded-for": ip } });
  assert.deepEqual([allowed(from("1.1.1.1")), allowed(from("1.1.1.1")), allowed(from("1.1.1.1")), allowed(from("2.2.2.2"))], [true, true, false, true]);
});

test("aviso: sem todas as variáveis, nada é enviado", async (t) => {
  const { calls } = intercept(t, () => new Response());
  for (const key of Object.keys(env)) {
    assert.equal(notifyConfig({ ...env, [key]: " " }), undefined, key);
    assert.equal(await sendNotice({ subject: "s", html: "h" }, { ...env, [key]: "" }), false);
  }
  assert.equal(calls.length, 0);
});

test("aviso: envia pelo Graph com o conteúdo do visitante escapado", async (t) => {
  const { calls } = intercept(t, (url) => (url.includes("/token") ? Response.json({ access_token: "token-de-teste" }) : new Response(null, { status: 202 })));
  const { contact } = parseContact({ ...valid, name: "<img src=x onerror=alert(1)>", challenge: "a & b\n<script>" });
  assert.equal(await sendNotice(contactNotice(contact, "https://example.com/painel"), env), true);
  assert.equal(calls[0].url, "https://login.microsoftonline.com/tenant/oauth2/v2.0/token");
  assert.equal(calls[0].init.body.get("scope"), "https://graph.microsoft.com/.default");
  assert.equal(calls[1].url, "https://graph.microsoft.com/v1.0/users/site%40example.com/sendMail");
  assert.equal(calls[1].init.headers.Authorization, "Bearer token-de-teste");
  const { message } = JSON.parse(calls[1].init.body);
  assert.deepEqual(message.toRecipients.map((entry) => entry.emailAddress.address), ["a@example.com", "b@example.com"]);
  assert.equal(message.replyTo[0].emailAddress.address, "ana@example.com");
  assert.doesNotMatch(message.body.content, /<img|<script/);
  assert.match(message.body.content, /a &amp; b<br>&lt;script&gt;/);
});

test("aviso: falha não lança erro nem expõe o segredo", async (t) => {
  let respond = () => Response.json({ error: "invalid_client", error_description: "segredo-de-teste" }, { status: 401 });
  const { logs } = intercept(t, (url) => respond(url));
  const notice = { subject: "s", html: "h" };
  assert.equal(await sendNotice(notice, env), false);
  respond = () => { throw new TypeError("segredo-de-teste"); };
  assert.equal(await sendNotice(notice, env), false);
  respond = (url) => (url.includes("/token") ? Response.json({ access_token: "token-de-teste" }) : Response.json({ error: { code: "ErrorAccessDenied", message: "site@example.com" } }, { status: 403 }));
  assert.equal(await sendNotice(notice, env), false);
  assert.deepEqual(logs, ["[aviso] e-mail não enviado: login 401 invalid_client", "[aviso] e-mail não enviado: TypeError", "[aviso] e-mail não enviado: envio 403 ErrorAccessDenied"]);
});

test("aviso de orçamento não leva custo nem e-mail de resposta inválido", async (t) => {
  const { calls } = intercept(t, (url) => (url.includes("/token") ? Response.json({ access_token: "t" }) : new Response(null, { status: 202 })));
  const quote = { number: "CR-20260101-001", customer: { name: "Ana", company: "Empresa", cnpj: "23.078.241/0001-59", email: "ana@" }, lines: [{ sku: "ABC", name: "Notebook", quantity: 2, shownPrice: 1234, price: 1234, cost: 987 }] };
  const notice = quoteNotice(quote, "https://example.com/painel");
  assert.match(notice.html, /2x Notebook/);
  assert.doesNotMatch(notice.html, /987/);
  await sendNotice(notice, env);
  assert.equal(JSON.parse(calls[1].init.body).message.replyTo, undefined);
});
