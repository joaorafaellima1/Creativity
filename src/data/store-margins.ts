/**
 * Margem da Creativity por categoria, em % sobre o custo da Ingram.
 * A primeira linha cujo termo aparece na categoria ou subcategoria do produto vence; a ordem importa.
 * Produtos sem regra usam STORE_MARKUP_PERCENT (padrão 20%).
 * O preço nunca fica abaixo do MAP do fabricante.
 *
 * Valores provisórios: iguais ao padrão até a pesquisa de margens de mercado ser concluída.
 */
export const categoryMargins: { label: string; terms: string[]; percent: number }[] = [
  { label: "Licenças e software", terms: ["software", "licen", "assinatura", "subscription"], percent: 20 },
  { label: "Notebooks e tablets", terms: ["notebook", "tablet"], percent: 20 },
  { label: "Desktops e workstations", terms: ["desktop", "workstation", "all in one", "mini pc"], percent: 20 },
  { label: "Monitores e TVs", terms: ["monitor", "tv"], percent: 20 },
  { label: "Servidores e storage", terms: ["servidor", "server", "storage"], percent: 20 },
  { label: "Redes", terms: ["rede", "network", "switch", "roteador", "wireless"], percent: 20 },
  { label: "Segurança", terms: ["seguran", "firewall", "vigil", "câmera", "camera"], percent: 20 },
  { label: "Energia", terms: ["nobreak", "energia", "estabilizador", "ups"], percent: 20 },
  { label: "Impressão e suprimentos", terms: ["impress", "toner", "cartucho", "suprimento"], percent: 20 },
  { label: "Armazenamento e memória", terms: ["ssd", "hd ", "disco", "memória", "memoria", "pendrive", "cartão de memória"], percent: 20 },
  { label: "Periféricos e acessórios", terms: ["periférico", "periferico", "acessório", "acessorio", "teclado", "mouse", "headset", "cabo", "adaptador"], percent: 20 },
  { label: "Celulares", terms: ["celular", "smartphone"], percent: 20 },
];
