/**
 * Imagens dos produtos pelo Open Icecat (https://icecat.biz), já que a API da Ingram não traz fotos.
 * Precisa de ICECAT_USERNAME (conta gratuita). Sem ele, a loja mostra o ícone da categoria.
 * Manual: https://iceclog.com/manual-for-icecat-json-product-requests/
 */

const brandAliases: Record<string, string> = {
  "HP INC.": "HP",
  "HP INC": "HP",
  "HEWLETT PACKARD ENTERPRISE": "HPE",
  "DELL CLIENT": "Dell",
  "DELL ENTERPRISE": "Dell",
  "LENOVO PCS": "Lenovo",
  "LENOVO DCG": "Lenovo",
  "ASUS NOTEBOOK": "ASUS",
  "ACER NOTEBOOK": "Acer",
};

export function icecatBrand(vendorName?: string) {
  const name = vendorName?.trim().toUpperCase();
  if (!name) return undefined;
  return brandAliases[name] ?? name.split(/\s+/)[0];
}

type IcecatImage = { HighPic?: string; Pic500x500?: string; LowPic?: string; ThumbPic?: string };

async function lookup(params: Record<string, string>) {
  const username = process.env.ICECAT_USERNAME?.trim();
  if (!username) return null;
  const token = process.env.ICECAT_API_TOKEN?.trim();
  const query = new URLSearchParams({ lang: "PT", shopname: username, content: "image", ...params });
  try {
    const response = await fetch(`https://live.icecat.biz/api?${query}`, {
      headers: { Accept: "application/json", ...(token ? { "api-token": token } : {}) },
      next: { revalidate: 60 * 60 * 24 * 7 },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: { Image?: IcecatImage } };
    const image = body.data?.Image;
    const url = image?.Pic500x500 || image?.LowPic || image?.HighPic;
    return url?.startsWith("https://") ? url : null;
  } catch {
    return null;
  }
}

/** Procura a foto pelo código de barras e, se não achar, pela marca + código do fabricante. */
export async function getProductImage({ gtin, brand, code }: { gtin?: string; brand?: string; code?: string }) {
  if (!process.env.ICECAT_USERNAME?.trim()) return null;
  const digits = gtin?.replace(/\D/g, "");
  if (digits && digits.length >= 8) {
    const byGtin = await lookup({ GTIN: digits });
    if (byGtin) return byGtin;
  }
  const icecatBrandName = icecatBrand(brand);
  if (!icecatBrandName || !code) return null;
  const byCode = await lookup({ Brand: icecatBrandName, ProductCode: code });
  if (byCode || !code.includes("#")) return byCode;
  return lookup({ Brand: icecatBrandName, ProductCode: code.split("#")[0] });
}
