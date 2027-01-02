import type { MetadataRoute } from "next";
import { publishedArticles } from "@/data/articles";
import { portfolioSolutions } from "@/data/portfolio";
import { segments } from "@/data/segments";
import { absoluteUrl } from "@/lib/format";
import { collectionOf, collectionPath, storeCollections } from "@/lib/store/collections.mjs";
import { findSavedProducts } from "@/lib/store/last-catalog";
import { dataDir } from "@/lib/store/storage";

// A lista de produtos é lida do disco a cada pedido: muda conforme o estoque.
export const dynamic = "force-dynamic";

const MAX_STORE_PRODUCTS = 300;
const storeEnabled = process.env.NEXT_PUBLIC_STORE_ENABLED === "true";

/** Só os produtos das páginas de compra, vistos com estoque nos últimos 30 dias. */
async function productRoutes() {
  if (!storeEnabled) return [];
  const saved = await findSavedProducts(dataDir(), {}).catch(() => []);
  return saved.filter((product) => collectionOf(product)).slice(0, MAX_STORE_PRODUCTS).map((product) => `/loja/produto/${encodeURIComponent(product.sku)}`);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = ["", "/solucoes", "/segmentos", "/metodologia", "/cases", "/diagnostico", "/calculadora", "/suporte-ti-londrina", ...(publishedArticles.length ? ["/conteudos"] : []), ...(storeEnabled ? ["/loja", ...storeCollections.map(collectionPath), "/loja/games", "/loja/nuvem"] : []), "/sobre", "/contato", "/politica-de-privacidade", "/politica-de-privacidade-ops-center", "/politica-de-cookies", "/termos-de-uso"];
  const dynamicRoutes = [
    ...portfolioSolutions.map((solution) => `/solucoes/${solution.slug}`),
    ...segments.map((segment) => `/segmentos/${segment.slug}`),
    ...publishedArticles.map((article) => `/conteudos/${article.slug}`),
    ...(await productRoutes()),
  ];
  return [...staticRoutes, ...dynamicRoutes].map((path) => ({ url: absoluteUrl(path || "/") }));
}

