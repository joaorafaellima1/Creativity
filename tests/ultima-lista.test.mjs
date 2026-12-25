import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { findSavedProduct, findSavedProducts, rememberProducts } from "../src/lib/store/last-catalog.ts";

const DAY = 86_400_000;
const now = Date.now();
const note = { sku: "aa1", name: "Notebook Básico", brand: "ASUS", rawCategory: "Computers", rawVendor: "ASUS INC" };
const monitor = { sku: "BB2", name: "Monitor 24", brand: "LG", rawCategory: "Displays", rawVendor: "LG" };

async function folder(t) {
  const dir = await mkdtemp(path.join(tmpdir(), "lista-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}
const skus = async (dir, search, at = now) => (await findSavedProducts(dir, search, at)).map((item) => item.sku);

test("última lista: busca sem acento, por filtro e por código", async (t) => {
  const dir = await folder(t);
  await rememberProducts(dir, [note], now - 1000);
  await rememberProducts(dir, [monitor], now);
  assert.deepEqual(await skus(dir, {}), ["BB2", "aa1"]);
  assert.deepEqual(await skus(dir, { query: "basico asus" }), ["aa1"]);
  assert.deepEqual(await skus(dir, { category: "Displays" }), ["BB2"]);
  assert.deepEqual(await skus(dir, { vendor: "LG", query: "notebook" }), []);
  assert.equal((await findSavedProduct(dir, "AA1", now)).name, "Notebook Básico");
  assert.equal(await findSavedProduct(dir, "ZZ9", now), undefined);
});

test("última lista: grava em disco no máximo uma vez por minuto", async (t) => {
  const dir = await folder(t);
  const onDisk = async () => Object.keys(JSON.parse(await readFile(path.join(dir, "ultima-lista.json"), "utf8")));
  await rememberProducts(dir, [note], now);
  await rememberProducts(dir, [monitor], now + 1000);
  assert.deepEqual(await onDisk(), ["AA1"]);
  await rememberProducts(dir, [note], now + 61_000);
  assert.deepEqual((await onDisk()).sort(), ["AA1", "BB2"]);
});

test("última lista: ignora produto visto há mais de 30 dias e arquivo estragado", async (t) => {
  const dir = await folder(t);
  await rememberProducts(dir, [note], now - 31 * DAY);
  assert.deepEqual(await skus(dir, {}), []);
  const broken = await folder(t);
  await writeFile(path.join(broken, "ultima-lista.json"), "{");
  assert.deepEqual(await skus(broken, {}), []);
  await rememberProducts(broken, [monitor], now);
  assert.deepEqual(await skus(broken, {}), ["BB2"]);
});
