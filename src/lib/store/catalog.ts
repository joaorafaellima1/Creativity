import { demoProducts } from "@/data/store";
import { getProductContent, getProductImage, type ProductContent } from "@/lib/store/icecat";
import { getIngramConfig, getIngramPriceAndAvailability, IngramError, searchIngramCatalog } from "@/lib/store/ingram";
import { prettyBrand, prettyName } from "@/lib/store/text.mjs";
import { categoryMargins } from "@/data/store-margins";
import { markupFor, parseMarkup, salePrice, stockLabel } from "@/lib/store/pricing.mjs";

export type StoreProduct = {
  sku: string;
  vendorPartNumber?: string;
  name: string;
  brand?: string;
  category?: string;
  /** Foto do Icecat, quando existir. */
  image?: string | null;
  /** Preço de venda já com margem, em BRL. null = sob consulta. */
  price: number | null;
  stock: { status: "disponivel" | "consulta"; label: string };
};

export type StoreMode = "live" | "demo" | "off";

export type CatalogResult = {
  mode: StoreMode;
  query: string;
  page: number;
  totalPages: number;
  total: number;
  products: StoreProduct[];
  error?: string;
};

/** A Ingram consulta preço e estoque de até 50 itens por chamada. */
export const PAGE_SIZE = 48;

export function getStoreMode(): StoreMode {
  if (getIngramConfig()) return "live";
  if (process.env.NODE_ENV !== "production" || process.env.STORE_DEMO === "true") return "demo";
  return "off";
}

export async function getCatalog(query: string, page: number, shipToState: string): Promise<CatalogResult> {
  const mode = getStoreMode();
  const base = { mode, query, page, totalPages: 1, total: 0, products: [] as StoreProduct[] };
  if (mode === "off") return base;
  if (mode === "demo") return demoCatalog(query, page);

  const config = getIngramConfig()!;
  const markup = parseMarkup(process.env.STORE_MARKUP_PERCENT);
  try {
    const search = await searchIngramCatalog(config, query, page, PAGE_SIZE);
    const items = (search.catalog ?? []).filter((item) => item.ingramPartNumber && item.discontinued !== "True");
    const prices = await getIngramPriceAndAvailability(config, items.map((item) => item.ingramPartNumber!), shipToState);
    const bySku = new Map(prices.map((entry) => [entry.ingramPartNumber, entry]));
    const allProducts = items.map((item) => {
      const pna = bySku.get(item.ingramPartNumber);
      // A Ingram Brasil devolve "BRR" como código do real.
      const sellable = pna?.pricing?.currencyCode ? ["BRL", "BRR"].includes(pna.pricing.currencyCode) : true;
      const product: StoreProduct = {
        sku: item.ingramPartNumber!,
        vendorPartNumber: item.vendorPartNumber,
        name: prettyName(item.description || item.vendorPartNumber || item.ingramPartNumber!),
        brand: item.vendorName ? prettyBrand(item.vendorName) : undefined,
        category: prettyName(item.subCategory || item.category),
        price: pna?.pricing && sellable ? salePrice(pna.pricing, markupFor(`${item.category ?? ""} ${item.subCategory ?? ""}`, categoryMargins, markup)) : null,
        stock: stockLabel(pna?.availability),
      };
      return { product, item };
    });
    // Só mostra o que tem estoque na Ingram agora; o restante continua disponível por cotação no contato.
    const inStock = allProducts.filter(({ product }) => product.stock.status === "disponivel");
    const products = await Promise.all(inStock.map(async ({ product, item }) => ({
      ...product,
      image: await getProductImage({ gtin: item.upcCode, brand: item.vendorName ? prettyBrand(item.vendorName) : undefined, code: item.vendorPartNumber }),
    })));
    const total = Number(search.recordsFound ?? allProducts.length);
    return { ...base, products, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
  } catch (error) {
    console.error("[loja] Ingram", error instanceof IngramError ? `${error.status} ${error.message} ${error.detail}` : error);
    return { ...base, error: "Não foi possível consultar o catálogo agora. Tente novamente em alguns minutos ou fale com a Creativity." };
  }
}

function demoCatalog(query: string, page: number): CatalogResult {
  const term = query.trim().toLowerCase();
  const filtered = term
    ? demoProducts.filter((product) => [product.name, product.brand, product.category, product.sku].some((field) => field?.toLowerCase().includes(term)))
    : demoProducts;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  return { mode: "demo", query, page, totalPages, total: filtered.length, products: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
}

export type ProductDetail = StoreProduct & {
  description?: string;
  upc?: string;
  productType?: string;
  /** Quantidade disponível na Ingram no momento da consulta. */
  quantity?: number;
  facts: { label: string; value: string }[];
  content: ProductContent | null;
};

/** Página do produto: dados da Ingram (busca pelo código), preço/estoque pela UF e ficha do Icecat. */
export async function getProduct(sku: string, shipToState: string): Promise<ProductDetail | null> {
  const mode = getStoreMode();
  if (mode === "off") return null;
  if (mode === "demo") {
    const product = demoProducts.find((item) => item.sku === sku);
    return product ? { ...product, facts: [], content: null } : null;
  }
  const config = getIngramConfig()!;
  try {
    const search = await searchIngramCatalog(config, sku, 1, 10);
    const item = search.catalog?.find((entry) => entry.ingramPartNumber?.toUpperCase() === sku.toUpperCase());
    if (!item) return null;
    const [[pna], content] = await Promise.all([
      getIngramPriceAndAvailability(config, [item.ingramPartNumber!], shipToState),
      getProductContent({ gtin: item.upcCode, brand: item.vendorName ? prettyBrand(item.vendorName) : undefined, code: item.vendorPartNumber }),
    ]);
    const sellable = pna?.pricing?.currencyCode ? ["BRL", "BRR"].includes(pna.pricing.currencyCode) : true;
    return {
      sku: item.ingramPartNumber!,
      vendorPartNumber: item.vendorPartNumber,
      name: prettyName(item.description || item.vendorPartNumber || item.ingramPartNumber!),
      brand: item.vendorName ? prettyBrand(item.vendorName) : undefined,
      category: prettyName(item.subCategory || item.category),
      image: content?.images[0] ?? null,
      price: pna?.pricing && sellable ? salePrice(pna.pricing, markupFor(`${item.category ?? ""} ${item.subCategory ?? ""}`, categoryMargins, parseMarkup(process.env.STORE_MARKUP_PERCENT))) : null,
      stock: stockLabel(pna?.availability),
      description: item.extraDescription ? prettyName(item.extraDescription) : undefined,
      upc: item.upcCode,
      productType: item.productType,
      quantity: pna?.availability?.totalAvailability,
      facts: [
        item.vendorName && { label: "Fabricante", value: prettyBrand(item.vendorName) },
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
      content,
    };
  } catch (error) {
    console.error("[loja] produto", error instanceof IngramError ? `${error.status} ${error.message} ${error.detail}` : error);
    throw error;
  }
}
