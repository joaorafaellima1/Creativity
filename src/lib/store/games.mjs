/**
 * Coleção de games da loja: buscas na Ingram que trazem itens de jogos e a separação em grupos.
 * Funções puras em .mjs para teste direto com node --test.
 */

/** Buscas que trazem itens de games no catálogo da Ingram Brasil (conferidas em 29/12/2026). */
export const gameQueries = ["power a", "nintendo", "game", "gamer", "gaming", "jogos", "evnia", "odyssey", "lucidsound"];

// Só entra o que for claramente de games: evita, por exemplo, switches de rede ou monitores comuns.
const GAME_TERMS = /\b(gamer|gaming|games?|jogos?|xbox|nintendo|joy-?con|playstation|ps5|power ?a|evnia|odyssey|lucidsound|g502)\b/i;

export const gameGroups = [
  { id: "consoles", title: "Controles e acessórios para console", test: /xbox|nintendo|switch 2|joy-?con|playstation|ps5|power ?a|controle/i },
  { id: "monitores", title: "Monitores gamer", test: /\b(monitor|mnt|mon)\b/i },
  { id: "perifericos", title: "Headsets, mouses e teclados", test: /headset|fone|mouse|teclado|lucidsound/i },
  { id: "outros", title: "Energia, projeção e mais", test: /./ },
];

const MATCH_ORDER = ["perifericos", "monitores", "consoles", "outros"];

export const isGameProduct = (product) => GAME_TERMS.test(`${product.name ?? ""} ${product.category ?? ""}`);

/** Junta os resultados das buscas, sem repetir, e separa por grupo (na ordem de gameGroups). */
export function groupGameProducts(lists) {
  const seen = new Set();
  const products = lists.flat().filter((product) => {
    // A Ingram às vezes tem dois códigos para o mesmo item, com o mesmo nome: mostra só um.
    const keys = [String(product.sku).toUpperCase(), String(product.name ?? "").toLowerCase().replace(/\W+/g, " ").trim()];
    if (keys.some((key) => seen.has(key)) || !isGameProduct(product)) return false;
    keys.forEach((key) => seen.add(key));
    return true;
  });
  return gameGroups
    .map((group) => ({ id: group.id, title: group.title, products: [] }))
    .map((group, index, all) => {
      if (index === 0) {
        for (const product of products) {
          // Headset para Xbox é headset: os periféricos são conferidos antes dos acessórios de console.
          const match = MATCH_ORDER.find((id) => gameGroups.find((entry) => entry.id === id).test.test(product.name ?? ""));
          const target = gameGroups.findIndex((entry) => entry.id === match);
          all[target === -1 ? all.length - 1 : target].products.push(product);
        }
      }
      return group;
    })
    .filter((group) => group.products.length);
}
