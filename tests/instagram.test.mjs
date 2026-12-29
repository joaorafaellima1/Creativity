import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { socialQueue } from "../src/data/social-queue.ts";
import { dueItems, publishDue } from "../src/lib/social/publisher.ts";
import * as storage from "../src/lib/store/storage.ts";

const noon = Date.parse("2027-01-04T15:05:00Z");
const story = { id: "s", day: "2027-01-04", kind: "story", images: ["a.jpg"], prices: { A1: 10.5 } };

async function scenario(over, run) {
  const dir = await mkdtemp(`${tmpdir()}/insta-`);
  const previous = process.env.STORE_DATA_DIR;
  process.env.STORE_DATA_DIR = dir;
  const log = { created: [], published: [], alerts: [], now: noon };
  const { api, ...rest } = over;
  const deps = {
    api: {
      account: async () => ({ id: "1", username: "creativitytecnologiabr" }),
      create: async (_account, fields) => { log.created.push(fields); return `c${log.created.length}`; },
      status: async () => "FINISHED",
      publish: async (_account, id) => { log.published.push(id); return `m-${id}`; },
      ...api,
    },
    username: "creativitytecnologiabr", imageUrl: (file) => `https://site/${file}`,
    prices: async (skus) => new Map(skus.map((sku) => [sku, { price: 10.5, inStock: true }])),
    claim: storage.claimSocial, save: storage.saveSocial, alert: async (_item, reason) => { log.alerts.push(reason); },
    now: () => log.now, wait: async () => undefined, ...rest,
  };
  try { await run(deps, log); } finally {
    if (previous === undefined) delete process.env.STORE_DATA_DIR; else process.env.STORE_DATA_DIR = previous;
    await rm(dir, { recursive: true, force: true });
  }
}

test("fila: artes existem, ids únicos, um story por dia sem pular dia", () => {
  assert.equal(new Set(socialQueue.map((item) => item.id)).size, socialQueue.length);
  for (const item of socialQueue) {
    for (const file of item.images) assert.ok(existsSync(new URL(`../public/social/${file}`, import.meta.url)), file);
    assert.ok(item.images.length >= 1 && item.images.length <= (item.kind === "post" ? 10 : 1));
    assert.equal(Boolean(item.video), item.kind === "reels", item.id);
    if (item.video) assert.ok(existsSync(new URL(`../public/social/${item.video}`, import.meta.url)), item.video);
    assert.ok((item.caption ?? "").length <= 2200);
    assert.equal(Boolean(item.caption), item.kind !== "story", item.id);
  }
  const days = socialQueue.filter((item) => item.kind === "story").map((item) => item.day);
  days.slice(1).forEach((day, index) => assert.equal(Date.parse(day) - Date.parse(days[index]), 86400_000, day));
});

test("horário: só no dia, das 12h às 18h de Brasília", () => {
  const at = (time) => dueItems([story], Date.parse(time)).length;
  assert.deepEqual([at("2027-01-04T14:59:00Z"), at("2027-01-04T15:00:00Z"), at("2027-01-04T20:59:00Z"), at("2027-01-04T21:00:00Z"), at("2027-01-05T15:00:00Z")], [0, 1, 1, 0, 0]);
});

test("story: publica uma vez, mesmo com chamadas ao mesmo tempo ou repetidas", () => scenario({}, async (deps, log) => {
  await Promise.all([publishDue([story], deps), publishDue([story], deps)]);
  log.now += 3600_000;
  await publishDue([story], deps);
  assert.deepEqual(log.created, [{ media_type: "STORIES", image_url: "https://site/a.jpg" }]);
  assert.deepEqual(log.published, ["c1"]);
}));

test("carrossel: cria as imagens, junta na ordem e leva a legenda", () => scenario({}, async (deps, log) => {
  await publishDue([{ id: "p", day: "2027-01-04", kind: "post", images: ["1.jpg", "2.jpg"], caption: "Oi" }], deps);
  assert.deepEqual(log.created.at(-1), { media_type: "CAROUSEL", children: "c1,c2", caption: "Oi" });
  assert.deepEqual(log.published, ["c3"]);
}));

test("reels: envia vídeo, capa e legenda; se o vídeo demora, continua do mesmo item", () => {
  let status = "IN_PROGRESS";
  return scenario({ api: { status: async () => status } }, async (deps, log) => {
    const reels = [{ id: "r", day: "2027-01-04", kind: "reels", video: "v.mp4", images: ["capa.jpg"], caption: "Oi" }];
    assert.deepEqual(await publishDue(reels, deps), { r: "falhou" });
    status = "FINISHED";
    assert.deepEqual(await publishDue(reels, deps), { r: "publicado" });
    assert.deepEqual(log.created, [{ media_type: "REELS", video_url: "https://site/v.mp4", cover_url: "https://site/capa.jpg", share_to_feed: "true", caption: "Oi" }]);
    assert.deepEqual(log.published, ["c1"]);
  });
});

test("oferta: preço diferente, sem preço ou sem estoque segura, avisa uma vez e sai se voltar", async () => {
  for (const found of [{ price: 10.51, inStock: true }, { price: null, inStock: true }, { price: 10.5, inStock: false }]) {
    let current = found;
    await scenario({ prices: async () => new Map([["A1", current]]) }, async (deps, log) => {
      assert.deepEqual(await publishDue([story], deps), { s: "segurado" });
      await publishDue([story], deps);
      assert.equal(log.alerts.length, 1);
      assert.equal(log.created.length, 0);
      current = { price: 10.5, inStock: true };
      assert.deepEqual(await publishDue([story], deps), { s: "publicado" });
    });
  }
});

test("outro perfil: nada é criado nem publicado", () => scenario({ api: { account: async () => ({ id: "2", username: "outro" }) } }, async (deps, log) => {
  assert.deepEqual(await publishDue([story], deps), { s: "falhou" });
  assert.equal(log.created.length, 0);
}));

test("resposta perdida ao publicar: confere o mesmo item e não publica de novo", () => {
  let status = "FINISHED";
  let calls = 0;
  return scenario({ api: { status: async () => status, publish: async () => { calls += 1; status = "PUBLISHED"; throw new Error("tempo esgotado"); } } }, async (deps, log) => {
    assert.deepEqual(await publishDue([story], deps), { s: "falhou" });
    assert.deepEqual(await publishDue([story], deps), { s: "publicado" });
    assert.equal(calls, 1);
    assert.equal(log.created.length, 1);
  });
});

test("falhas seguidas: para na quarta e avisa uma vez", () => scenario({ api: { create: async () => { throw new Error("Instagram 500"); } } }, async (deps, log) => {
  for (let index = 0; index < 6; index += 1) await publishDue([story], deps);
  assert.equal((await storage.listSocial()).s.tries, 4);
  assert.equal(log.alerts.length, 1);
}));

test("API da Meta: endereço, conta e acesso no cabeçalho; o erro não traz o acesso", async () => {
  const { instagramApi } = await import("../src/lib/social/instagram.ts");
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init }); return Response.json({ id: "9", username: "creativitytecnologiabr" }); };
  try {
    const api = instagramApi("segredo", "178");
    assert.deepEqual(await api.account(), { id: "178", username: "creativitytecnologiabr" });
    await api.create("178", { media_type: "STORIES", image_url: "https://site/a.jpg" });
    await api.publish("178", "9");
    assert.deepEqual(calls.map(({ url }) => url), ["178?fields=username", "178/media", "178/media_publish"].map((path) => `https://graph.facebook.com/v27.0/${path}`));
    assert.ok(calls.every(({ url, init }) => !url.includes("segredo") && init.headers.Authorization === "Bearer segredo"));
    assert.equal(calls[1].init.body.get("media_type"), "STORIES");
    globalThis.fetch = async () => Response.json({ error: { code: 190, message: "segredo" } }, { status: 400 });
    await assert.rejects(api.account(), (error) => error.message === "Instagram 400 código 190/-");
  } finally { globalThis.fetch = original; }
});
