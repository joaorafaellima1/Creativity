import { getIngramConfig, searchIngramCatalog } from "@/lib/store/ingram";

export type CatalogFacets = { categories: string[]; vendors: string[] };

/** Páginas de 100 itens lidas para montar os filtros. A Ingram não tem um endpoint de categorias. */
const SAMPLE_PAGES = 10;
const DAY = 86_400;

let cache: { expiresAt: number; value: Promise<CatalogFacets> } | undefined;

/**
 * Categorias e fabricantes mais comuns do catálogo, a partir de uma amostra do catálogo,
 * guardados por 24 horas. Fabricantes ordenados pela quantidade de itens.
 */
export function getCatalogFacets(): Promise<CatalogFacets> {
  const config = getIngramConfig();
  if (!config) return Promise.resolve({ categories: [], vendors: [] });
  if (cache && cache.expiresAt > Date.now()) return cache.value;
  const value = (async () => {
    const categories = new Map<string, number>();
    const vendors = new Map<string, number>();
    const pages = await Promise.allSettled(Array.from({ length: SAMPLE_PAGES }, (_, index) => searchIngramCatalog(config, "", index + 1, 100, {}, DAY)));
    for (const page of pages) {
      if (page.status !== "fulfilled") continue;
      for (const item of page.value.catalog ?? []) {
        if (item.category) categories.set(item.category, (categories.get(item.category) ?? 0) + 1);
        if (item.vendorName) vendors.set(item.vendorName, (vendors.get(item.vendorName) ?? 0) + 1);
      }
    }
    const byCount = (map: Map<string, number>) => [...map.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
    return { categories: byCount(categories).sort((a, b) => a.localeCompare(b, "pt-BR")), vendors: byCount(vendors).slice(0, 60).sort((a, b) => a.localeCompare(b, "pt-BR")) };
  })();
  cache = { expiresAt: Date.now() + DAY * 1000, value };
  value.then((result) => { if (!result.categories.length) cache = undefined; }, () => { cache = undefined; });
  return value;
}

/** Junta a amostra com o que apareceu na página atual e garante que o filtro escolhido está na lista. */
export function mergeFacet(base: string[], extra: string[], selected?: string) {
  const all = new Set([...base, ...extra, ...(selected ? [selected] : [])]);
  return [...all].sort((a, b) => a.localeCompare(b, "pt-BR"));
}
