/**
 * Regras de preço da loja. Arquivo .mjs para ser testado direto com node --test.
 * O custo da Ingram (customerPrice) nunca sai do servidor: o site só mostra o preço de venda.
 */

export const DEFAULT_MARKUP_PERCENT = 20;

export function parseMarkup(value) {
  const parsed = Number(String(value ?? "").replace(",", "."));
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
