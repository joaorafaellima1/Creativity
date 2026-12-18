import { demoProducts } from "@/data/store";
import { getProductImage } from "@/lib/store/icecat";
import { getIngramConfig, getIngramPriceAndAvailability, IngramError, searchIngramCatalog } from "@/lib/store/ingram";
import { parseMarkup, salePrice, stockLabel } from "@/lib/store/pricing.mjs";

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
        name: item.description || item.vendorPartNumber || item.ingramPartNumber!,
        brand: item.vendorName,
        category: item.subCategory || item.category,
        price: pna?.pricing && sellable ? salePrice(pna.pricing, markup) : null,
        stock: stockLabel(pna?.availability),
      };
      return { product, item };
    });
    // Só mostra o que tem estoque na Ingram agora; o restante continua disponível por cotação no contato.
    const inStock = allProducts.filter(({ product }) => product.stock.status === "disponivel");
    const products = await Promise.all(inStock.map(async ({ product, item }) => ({
      ...product,
      image: await getProductImage({ gtin: item.upcCode, brand: item.vendorName, code: item.vendorPartNumber }),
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
