import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Últimos produtos vistos na Ingram, gravados em disco para a loja não ficar vazia quando ela não responde.
 * Guarda só a identificação do produto. Preço e estoque mudam a toda hora e nunca saem daqui.
 */
export type SavedProduct = {
  sku: string;
  vendorPartNumber?: string;
  name: string;
  brand?: string;
  category?: string;
  endUserRequired?: boolean;
  /** Nomes como a Ingram escreve, usados pelos filtros da loja. */
  rawCategory?: string;
  rawVendor?: string;
};

type Entry = SavedProduct & { seenAt: number };
type Saved = Record<string, Entry>;

const FILE = "ultima-lista.json";
const MAX_PRODUCTS = 1500;
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;
const WRITE_INTERVAL = 60_000;

type Store = { saved: Promise<Saved>; writtenAt: number; writing: Promise<unknown> };
const stores = new Map<string, Store>();

function open(dir: string): Store {
  let store = stores.get(dir);
  if (!store) {
    const saved = readFile(path.join(dir, FILE), "utf8").then((text) => JSON.parse(text) as Saved).catch(() => ({}) as Saved);
    store = { saved, writtenAt: 0, writing: Promise.resolve() };
    stores.set(dir, store);
  }
  return store;
}

/** Junta os produtos aos já guardados. Grava no máximo uma vez por minuto. */
export async function rememberProducts(dir: string, products: SavedProduct[], now = Date.now()) {
  if (!products.length) return;
  const store = open(dir);
  const saved = await store.saved;
  for (const product of products) saved[product.sku.toUpperCase()] = { ...product, seenAt: now };
  if (now - store.writtenAt < WRITE_INTERVAL) return;
  store.writtenAt = now;

  const newest = Object.entries(saved).sort(([, a], [, b]) => b.seenAt - a.seenAt);
  for (const [sku] of newest.slice(MAX_PRODUCTS)) delete saved[sku];
  const text = JSON.stringify(saved);
  store.writing = store.writing.catch(() => undefined).then(async () => {
    await mkdir(dir, { recursive: true });
    const target = path.join(dir, FILE);
    const temp = `${target}.${process.pid}.tmp`;
    await writeFile(temp, text, "utf8");
    await rename(temp, target);
  });
  await store.writing;
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Produtos guardados que combinam com a busca, do visto há menos tempo para o mais antigo. */
export async function findSavedProducts(dir: string, search: { query?: string; category?: string; vendor?: string }, now = Date.now()): Promise<SavedProduct[]> {
  const terms = plain(search.query ?? "").split(/\s+/).filter(Boolean);
  return Object.values(await open(dir).saved)
    .filter((item) => now - item.seenAt < MAX_AGE)
    .filter((item) => (!search.category || item.rawCategory === search.category) && (!search.vendor || item.rawVendor === search.vendor))
    .filter((item) => {
      const text = plain([item.name, item.brand, item.category, item.rawCategory, item.sku, item.vendorPartNumber].filter(Boolean).join(" "));
      return terms.every((term) => text.includes(term));
    })
    .sort((a, b) => b.seenAt - a.seenAt);
}

export async function findSavedProduct(dir: string, sku: string, now = Date.now()): Promise<SavedProduct | undefined> {
  const item = (await open(dir).saved)[sku.toUpperCase()];
  return item && now - item.seenAt < MAX_AGE ? item : undefined;
}
