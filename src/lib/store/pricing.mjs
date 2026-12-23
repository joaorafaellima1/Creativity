/**
 * Regras de preço da loja. Arquivo .mjs para ser testado direto com node --test.
 * O custo da Ingram (customerPrice) nunca sai do servidor: o site só mostra o preço de venda.
 */

export const DEFAULT_MARKUP_PERCENT = 20;

export function parseMarkup(value) {
  const text = String(value ?? "").trim();
  // Number("") é 0: sem a variável, a margem padrão viraria 0% e a loja mostraria o preço de custo.
  if (!text) return DEFAULT_MARKUP_PERCENT;
  const parsed = Number(text.replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 300 ? parsed : DEFAULT_MARKUP_PERCENT;
}

/**
 * Preço de venda = custo + margem, nunca abaixo do MAP (preço mínimo anunciado exigido pelo fabricante).
 * Retorna null quando a Ingram não informa custo, para o produto aparecer como "sob consulta".
 */
export function salePrice({ customerPrice, mapPrice }, markupPercent) {
  if (typeof customerPrice !== "number" || !(customerPrice > 0)) return null;
  const withMargin = customerPrice * (1 + markupPercent / 100);
  const floor = typeof mapPrice === "number" && mapPrice > 0 ? mapPrice : 0;
  return Math.ceil(Math.max(withMargin, floor) * 100) / 100;
}

export function stockLabel(availability) {
  if (!availability) return { status: "consulta", label: "Consultar prazo" };
  const total = Number(availability.totalAvailability ?? 0);
  if (availability.available && total > 0) return { status: "disponivel", label: total > 10 ? "Em estoque" : `Últimas ${total} unidades` };
  return { status: "consulta", label: "Sob encomenda" };
}

/**
 * Margem por categoria: a primeira regra cujo termo aparece na categoria/subcategoria do produto vence.
 * Sem regra correspondente, usa a margem padrão (STORE_MARKUP_PERCENT).
 */
export function markupFor(categoryText, rules, fallback) {
  const text = String(categoryText ?? "").toLowerCase();
  const rule = rules.find((entry) => entry.terms.some((term) => text.includes(term.toLowerCase())));
  return rule && Number.isFinite(rule.percent) ? rule.percent : fallback;
}

const isFalse = (value) => value === false || String(value).toLowerCase() === "false";
const isTrue = (value) => value === true || String(value).toLowerCase() === "true";

/**
 * Item que a Creativity pode vender: não descontinuado e autorizado para compra na Ingram.
 * Só bloqueia quando a Ingram diz explicitamente que não; campo ausente não bloqueia.
 */
export function purchasable(item, pna) {
  if (isTrue(item?.discontinued)) return false;
  if (isFalse(item?.authorizedToPurchase)) return false;
  if (isFalse(pna?.productAuthorized)) return false;
  return true;
}

/** Previsão de chegada mais próxima entre os centros de distribuição, em AAAA-MM-DD, ou null. */
export function earliestEta(warehouses) {
  const dates = (Array.isArray(warehouses) ? warehouses : [])
    .map((entry) => String(entry?.quantityBackorderedEta ?? "").slice(0, 10))
    .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= new Date().toISOString().slice(0, 10))
    .sort();
  return dates[0] ?? null;
}

/** Estoque por centro de distribuição, só com os que têm unidades ou previsão. */
export function warehouseStock(warehouses) {
  return (Array.isArray(warehouses) ? warehouses : [])
    .map((entry) => ({
      location: String(entry?.location ?? entry?.warehouseId ?? "").trim(),
      quantity: Math.max(0, Number(entry?.quantityAvailable ?? 0) || 0),
      eta: String(entry?.quantityBackorderedEta ?? "").slice(0, 10) || null,
    }))
    .filter((entry) => entry.location && (entry.quantity > 0 || entry.eta))
    .sort((a, b) => b.quantity - a.quantity);
}
