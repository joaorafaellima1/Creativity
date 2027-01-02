import { gameQueries, groupGameProducts } from "@/lib/store/games.mjs";
import { collectionProducts, findCollection } from "@/lib/store/collections.mjs";
import { demoProducts } from "@/data/store";
import { getProductContent, getProductImage, type ProductContent } from "@/lib/store/icecat";
import { getIngramConfig, getIngramPriceAndAvailability, IngramError, searchIngramCatalog, type IngramCatalogItem, type IngramPriceAvailability } from "@/lib/store/ingram";
import { productBrand, prettyName } from "@/lib/store/text.mjs";
import { categoryMargins } from "@/data/store-margins";
import { marketPrices, priceOnRequest } from "@/data/market-prices";
import { dataDir, getManualImages } from "@/lib/store/storage";
import { findSavedProduct, findSavedProducts, rememberProducts, type SavedProduct } from "@/lib/store/last-catalog";
import { earliestEta, freshMarketPrice, marketSalePrice, markupFor, parseMarkup, purchasable, salePrice, stockLabel, warehouseStock } from "@/lib/store/pricing.mjs";

export type StoreProduct = {
  sku: string;
  vendorPartNumber?: string;
  name: string;
  brand?: string;
  category?: string;
  /** Foto do painel (ou do exemplo), já conhecida. */
  image?: string | null;
  /** Busca da foto no Icecat, para a lista aparecer sem esperar por ela. */
  photo?: Promise<string | null>;
  /** Preço de venda já com margem, em BRL. null = sob consulta. */
  price: number | null;
  stock: { status: "disponivel" | "consulta"; label: string };
  /** O fabricante exige os dados do usuário final no pedido. */
  endUserRequired?: boolean;
};

export type CatalogFilters = { category?: string; vendor?: string };

export type StoreMode = "live" | "demo" | "off";

export type CatalogResult = {
  mode: StoreMode;
  query: string;
  filters: CatalogFilters;
  /** Categorias e fabricantes presentes nesta página, para completar os filtros. */
  pageFacets: { categories: string[]; vendors: string[] };
  page: number;
  totalPages: number;
  total: number;
  products: StoreProduct[];
  /** A Ingram não respondeu: são os últimos produtos vistos, sem preço nem estoque. */
  stale?: boolean;
  error?: string;
};

/** A Ingram consulta preço e estoque de até 50 itens por chamada. */
export const PAGE_SIZE = 48;

export function getStoreMode(): StoreMode {
  if (getIngramConfig()) return "live";
  if (process.env.NODE_ENV !== "production" || process.env.STORE_DEMO === "true") return "demo";
  return "off";
}

const isTrue = (value?: string | boolean) => value === true || String(value).toLowerCase() === "true";
const sellableCurrency = (pna?: IngramPriceAvailability) => (pna?.pricing?.currencyCode ? ["BRL", "BRR"].includes(pna.pricing.currencyCode) : true);
const categoryText = (item: IngramCatalogItem) => `${item.category ?? ""} ${item.subCategory ?? ""}`;

function priceFor(item: IngramCatalogItem, pna: IngramPriceAvailability | undefined) {
  const sku = item.ingramPartNumber?.toUpperCase() ?? "";
  if (!pna?.pricing || !sellableCurrency(pna) || priceOnRequest.includes(sku)) return null;
  const markup = markupFor(categoryText(item), categoryMargins, parseMarkup(process.env.STORE_MARKUP_PERCENT));
  return marketSalePrice(pna.pricing, markup, freshMarketPrice(marketPrices[sku]));
}

const toSaved = (product: StoreProduct, item: IngramCatalogItem): SavedProduct => ({
  sku: product.sku,
  vendorPartNumber: product.vendorPartNumber,
  name: product.name,
  brand: product.brand,
  category: product.category,
  endUserRequired: product.endUserRequired,
  rawCategory: item.category,
  rawVendor: item.vendorName,
});

/** Produto guardado, para quando a Ingram não responde. Preço e estoque ficam para o orçamento. */
const fromSaved = (saved: SavedProduct, image: string | null): StoreProduct => ({
  sku: saved.sku,
  vendorPartNumber: saved.vendorPartNumber,
  name: saved.name,
  brand: saved.brand,
  category: saved.category,
  endUserRequired: saved.endUserRequired,
  image,
  price: null,
  stock: { status: "consulta", label: "Estoque a confirmar" },
});

export async function getCatalog(query: string, page: number, shipToState: string, filters: CatalogFilters = {}): Promise<CatalogResult> {
  const mode = getStoreMode();
  const base = { mode, query, filters, pageFacets: { categories: [] as string[], vendors: [] as string[] }, page, totalPages: 1, total: 0, products: [] as StoreProduct[] };
  if (mode === "off") return base;
  if (mode === "demo") {
    const demo = demoCatalog(query, page);
    const manual = await getManualImages();
    return { ...base, ...demo, products: demo.products.map((product) => ({ ...product, image: manual[product.sku.toUpperCase()]?.src ?? product.image })) };
  }

  const config = getIngramConfig()!;
  try {
    const search = await searchIngramCatalog(config, query, page, PAGE_SIZE, { category: filters.category ?? "", vendor: filters.vendor ?? "" });
    const found = (search.catalog ?? []).filter((item) => item.ingramPartNumber);
    const pageFacets = {
      categories: [...new Set(found.map((item) => item.category).filter((value): value is string => Boolean(value)))],
      vendors: [...new Set(found.map((item) => item.vendorName).filter((value): value is string => Boolean(value)))],
    };
    const items = found.filter((item) => purchasable(item));
    const prices = await getIngramPriceAndAvailability(config, items.map((item) => item.ingramPartNumber!), shipToState, { cacheSeconds: 300 });
    const bySku = new Map(prices.map((entry) => [entry.ingramPartNumber, entry]));
    const allProducts = items
      .filter((item) => purchasable(item, bySku.get(item.ingramPartNumber)))
      .map((item) => {
        const pna = bySku.get(item.ingramPartNumber);
        const product: StoreProduct = {
          sku: item.ingramPartNumber!,
          vendorPartNumber: item.vendorPartNumber,
          name: prettyName(item.description || item.vendorPartNumber || item.ingramPartNumber!),
          brand: item.vendorName ? productBrand(item.vendorName) : undefined,
          category: prettyName(item.subCategory || item.category),
          price: priceFor(item, pna),
          stock: stockLabel(pna?.availability),
          endUserRequired: isTrue(item.endUserRequired) || pna?.endUserInfoRequired === true,
        };
        return { product, item };
      });
    // Só mostra o que tem estoque na Ingram agora; o restante continua disponível por cotação no contato.
    const inStock = allProducts.filter(({ product }) => product.stock.status === "disponivel");
    rememberProducts(dataDir(), inStock.map(({ product, item }) => toSaved(product, item))).catch((error) => console.error("[loja] última lista", error));
    const manual = await getManualImages();
    const products = inStock.map(({ product, item }) => {
      const image = manual[product.sku.toUpperCase()]?.src;
      return image ? { ...product, image } : { ...product, photo: getProductImage({ gtin: item.upcCode, brand: item.vendorName ? productBrand(item.vendorName) : undefined, code: item.vendorPartNumber }) };
    });
    const total = Number(search.recordsFound ?? allProducts.length);
    return { ...base, pageFacets, products, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
  } catch (error) {
    console.error("[loja] Ingram", error instanceof IngramError ? `${error.status} ${error.message} ${error.detail}` : error);
    const saved = await findSavedProducts(dataDir(), { query, ...filters });
    const shown = saved.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    if (shown.length) {
      const manual = await getManualImages();
      const products = shown.map((product) => fromSaved(product, manual[product.sku.toUpperCase()]?.src ?? null));
      return { ...base, products, total: saved.length, totalPages: Math.ceil(saved.length / PAGE_SIZE), stale: true };
    }
    return { ...base, error: "Não foi possível consultar o catálogo agora. Tente novamente em alguns minutos ou fale com a Creativity." };
  }
}

function demoCatalog(query: string, page: number) {
  const term = query.trim().toLowerCase();
  const filtered = term
    ? demoProducts.filter((product) => [product.name, product.brand, product.category, product.sku].some((field) => field?.toLowerCase().includes(term)))
    : demoProducts;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  return { mode: "demo" as const, query, page, totalPages, total: filtered.length, products: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
}

export type ProductDetail = StoreProduct & {
  description?: string;
  upc?: string;
  productType?: string;
  /** Quantidade disponível na Ingram no momento da consulta. */
  quantity?: number;
  /** Estoque por centro de distribuição da Ingram. */
  warehouses: { location: string; quantity: number; eta: string | null }[];
  /** Previsão de reposição (AAAA-MM-DD) quando está sem estoque. */
  eta: string | null;
  acceptBackOrder: boolean;
  discontinued: boolean;
  /** Código Ingram do substituto indicado, quando o item sai de linha. */
  replacementSku?: string;
  /** Preço sugerido pelo fabricante, só quando é maior que o nosso preço. */
  listPrice?: number;
  facts: { label: string; value: string }[];
  /** Fotos, resumo e especificações do Icecat. A página mostra preço e estoque sem esperar por elas. */
  content: Promise<ProductContent | null>;
};

/** Página do produto: dados da Ingram (busca pelo código), preço/estoque pela UF e ficha do Icecat. */
export async function getProduct(sku: string, shipToState: string): Promise<ProductDetail | null> {
  const mode = getStoreMode();
  if (mode === "off") return null;
  if (mode === "demo") {
    const product = demoProducts.find((item) => item.sku === sku);
    return product ? { ...product, facts: [], content: Promise.resolve(null), warehouses: [], eta: null, acceptBackOrder: false, discontinued: false } : null;
  }
  const config = getIngramConfig()!;
  try {
    const search = await searchIngramCatalog(config, sku, 1, 10);
    const item = search.catalog?.find((entry) => entry.ingramPartNumber?.toUpperCase() === sku.toUpperCase());
    if (!item) return null;
    const icecat = getProductContent({ gtin: item.upcCode, brand: item.vendorName ? productBrand(item.vendorName) : undefined, code: item.vendorPartNumber });
    const [[pna], manual] = await Promise.all([
      getIngramPriceAndAvailability(config, [item.ingramPartNumber!], shipToState, { cacheSeconds: 120 }),
      getManualImages(),
    ]);
    const manualImage = manual[item.ingramPartNumber!.toUpperCase()]?.src;
    const price = purchasable(item, pna) ? priceFor(item, pna) : null;
    const retail = pna?.pricing?.retailPrice;
    return {
      sku: item.ingramPartNumber!,
      vendorPartNumber: item.vendorPartNumber,
      name: prettyName(item.description || item.vendorPartNumber || item.ingramPartNumber!),
      brand: item.vendorName ? productBrand(item.vendorName) : undefined,
      category: prettyName(item.subCategory || item.category),
      image: manualImage ?? null,
      price,
      stock: stockLabel(pna?.availability),
      endUserRequired: isTrue(item.endUserRequired) || pna?.endUserInfoRequired === true,
      warehouses: warehouseStock(pna?.availability?.availabilityByWarehouse),
      eta: earliestEta(pna?.availability?.availabilityByWarehouse),
      acceptBackOrder: pna?.acceptBackOrder === true,
      discontinued: !purchasable(item, pna),
      replacementSku: item.replacementSku?.trim() || undefined,
      listPrice: price !== null && sellableCurrency(pna) && typeof retail === "number" && retail > price * 1.02 ? retail : undefined,
      description: item.extraDescription ? prettyName(item.extraDescription) : undefined,
      upc: item.upcCode,
      productType: item.productType,
      quantity: pna?.availability?.totalAvailability,
      facts: [
        item.vendorName && { label: "Fabricante", value: productBrand(item.vendorName) },
        item.vendorPartNumber && { label: "Código do fabricante", value: item.vendorPartNumber },
        { label: "Código Ingram", value: item.ingramPartNumber! },
        item.upcCode && { label: "Código de barras (EAN/UPC)", value: item.upcCode },
        (item.category || item.subCategory) && { label: "Categoria", value: [item.category, item.subCategory].filter(Boolean).map((part) => prettyName(part)).join(" › ") },
        item.productType && { label: "Tipo", value: prettyName(item.productType) },
        item.hasWarranty === "True" && { label: "Garantia", value: "Garantia do fabricante" },
        item.directShip === "True" && { label: "Envio", value: "Enviado direto pelo fabricante" },
        pna?.returnableProduct === false && { label: "Devolução", value: "Produto não retornável" },
        item.newProduct === "True" && { label: "Lançamento", value: "Produto novo no catálogo" },
      ].filter((fact): fact is { label: string; value: string } => Boolean(fact)),
      content: manualImage ? icecat.then((content) => ({ images: [manualImage, ...(content?.images ?? [])], summary: content?.summary, specs: content?.specs ?? [] })) : icecat,
    };
  } catch (error) {
    console.error("[loja] produto", error instanceof IngramError ? `${error.status} ${error.message} ${error.detail}` : error);
    const saved = await findSavedProduct(dataDir(), sku);
    if (!saved) throw error;
    const manual = await getManualImages();
    return {
      ...fromSaved(saved, manual[saved.sku.toUpperCase()]?.src ?? null),
      stock: { status: "consulta", label: "Preço e estoque não estão disponíveis agora. Inclua no orçamento e nós confirmamos." },
      warehouses: [],
      eta: null,
      acceptBackOrder: false,
      discontinued: false,
      facts: [
        saved.brand && { label: "Fabricante", value: saved.brand },
        saved.vendorPartNumber && { label: "Código do fabricante", value: saved.vendorPartNumber },
        { label: "Código Ingram", value: saved.sku },
      ].filter((fact): fact is { label: string; value: string } => Boolean(fact)),
      content: Promise.resolve(null),
    };
  }
}

/** Preço de venda, custo e estoque de vários itens, para registrar orçamentos e propostas. Só no servidor. */
export async function quoteSnapshot(skus: string[], shipToState: string) {
  const result = new Map<string, { price: number | null; cost: number | null; inStock: boolean }>();
  const config = getIngramConfig();
  if (!config || !skus.length) return result;
  for (let index = 0; index < skus.length; index += 50) {
    const chunk = skus.slice(index, index + 50);
    const [prices, items] = await Promise.all([
      getIngramPriceAndAvailability(config, chunk, shipToState, { cacheSeconds: 120 }),
      Promise.all(chunk.map((sku) => searchIngramCatalog(config, sku, 1, 5).then((search) => search.catalog?.find((entry) => entry.ingramPartNumber?.toUpperCase() === sku.toUpperCase())).catch(() => undefined))),
    ]);
    chunk.forEach((sku, position) => {
      const pna = prices.find((entry) => entry.ingramPartNumber?.toUpperCase() === sku.toUpperCase());
      const item = items[position] ?? { ingramPartNumber: sku };
      const cost = pna?.pricing && sellableCurrency(pna) && typeof pna.pricing.customerPrice === "number" ? pna.pricing.customerPrice : null;
      result.set(sku, { price: priceFor(item, pna), cost, inStock: stockLabel(pna?.availability).status === "disponivel" });
    });
  }
  return result;
}

/** Preço de venda sobre um custo informado (por exemplo, preço especial de uma cotação da Ingram). */
export function saleFromCost(cost: number, categoryHint: string) {
  return salePrice({ customerPrice: cost }, markupFor(categoryHint, categoryMargins, parseMarkup(process.env.STORE_MARKUP_PERCENT)));
}

/** Página de compra de um tipo de produto (notebook, switch...): só itens com estoque, do menor preço para o maior. */
export async function getCollection(slug: string, shipToState: string): Promise<{ products: StoreProduct[]; error?: string }> {
  const collection = findCollection(slug);
  if (!collection) return { products: [] };
  const results = await Promise.all(collection.queries.map((query) => getCatalog(query, 1, shipToState).catch(() => undefined)));
  const ok = results.filter((result): result is CatalogResult => Boolean(result) && !result!.error);
  return { products: collectionProducts(collection, ok.map((result) => result.products)), error: ok.length ? undefined : "Não foi possível consultar os produtos agora. Tente novamente em alguns minutos." };
}

/** Coleção de games: junta as buscas de jogos (só itens com estoque) e separa por grupo. */
export async function getGamesCollection(shipToState: string) {
  const results = await Promise.all(gameQueries.map((query) => getCatalog(query, 1, shipToState).catch(() => undefined)));
  const ok = results.filter((result): result is CatalogResult => Boolean(result) && !result!.error);
  return { mode: getStoreMode(), groups: groupGameProducts(ok.map((result) => result.products)), error: ok.length ? undefined : "Não foi possível consultar os produtos de games agora. Tente novamente em alguns minutos." };
}
