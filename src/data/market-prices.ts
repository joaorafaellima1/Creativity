/**
 * Menor preço à vista encontrado em lojas brasileiras para o mesmo código de fabricante, com o item à venda.
 * A chave é o código Ingram, em maiúsculas. checkedAt é o dia em que a loja mostrava o preço (AAAA-MM-DD).
 * Vale por 21 dias; depois disso o produto volta à margem normal (regra em src/lib/store/pricing.mjs).
 * Este repositório é público: nunca anotar aqui o custo da Ingram.
 */
export const marketPrices: Record<string, { price: number; store: string; checkedAt: string }> = {
  // Ubiquiti UniFi U6+
  AA27636: { price: 701.99, store: "Mundo da Rede", checkedAt: "2027-01-01" },
  // LG 27MS500-B
  AA25620: { price: 721.9, store: "KaBuM! (TNTINFO)", checkedAt: "2026-12-28" },
  // Notebook Lenovo V15 G4, Ryzen 3, 8 GB, 256 GB (83UY0003BO)
  AA48173: { price: 4409.1, store: "Fast Shop", checkedAt: "2027-01-01" },
};

/**
 * Itens cujo preço vindo da Ingram está claramente errado: aparecem como "sob consulta".
 * L557600B (Aruba AP-535) saía por R$ 458 mil e L650055B (Zebra ZT411), por R$ 898 mil.
 */
export const priceOnRequest = ["L557600B", "L650055B"];
