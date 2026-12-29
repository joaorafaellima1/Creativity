/**
 * Margem da Creativity por categoria, em % sobre o custo da Ingram.
 * A primeira linha cujo termo aparece na categoria ou subcategoria do produto vence: a ordem importa
 * (regras mais específicas primeiro). Produtos sem regra usam STORE_MARKUP_PERCENT (padrão 20%).
 * O preço nunca fica abaixo do MAP do fabricante.
 *
 * Valores aprovados pelo João em 18/12/2026, a partir da pesquisa de margens de mercado:
 * margem menor no que o cliente compara com facilidade e maior no que quase ninguém pesquisa.
 * Se o custo da Ingram vier sem impostos, as margens precisam ser revistas.
 */
export const categoryMargins: { label: string; terms: string[]; percent: number }[] = [
  { label: "Assinaturas recorrentes", terms: ["assinatura", "subscription", "cloud", "nuvem", "saas"], percent: 18 },
  { label: "Licenças e software", terms: ["software", "licen"], percent: 12 },
  { label: "Suprimentos", terms: ["suprimento", "toner", "cartucho", "tinta", "fita", "cilindro", "papel"], percent: 25 },
  // "Switches e Hubs" e os headsets caíam em "Cabos e acessórios" (40%) por causa dos termos "hub" e "acessório".
  { label: "Switches", terms: ["switches e hubs"], percent: 22 },
  { label: "Headsets e áudio", terms: ["acessórios para telefonia, áudio"], percent: 30 },
  { label: "Impressoras", terms: ["impress", "multifuncional", "scanner", "plotter"], percent: 12 },
  { label: "Cabos e acessórios", terms: ["cabo", "adaptador", "acessório", "acessorio", "suporte", "mochila", "case", "capa", "carregador", "hub", "dock"], percent: 40 },
  { label: "Periféricos", terms: ["periférico", "periferico", "teclado", "mouse", "headset", "fone", "webcam", "caixa de som", "microfone"], percent: 30 },
  { label: "Notebooks e tablets", terms: ["notebook", "tablet", "chromebook"], percent: 12 },
  { label: "Desktops e workstations", terms: ["desktop", "workstation", "all in one", "mini pc"], percent: 12 },
  { label: "Monitores", terms: ["monitor", "tv"], percent: 15 },
  { label: "Storage e NAS", terms: ["storage", "nas", "armazenamento externo", "hd externo", "backup"], percent: 18 },
  { label: "Servidores", terms: ["servidor", "server"], percent: 15 },
  { label: "Componentes", terms: ["componente", "memória", "memoria", "processador", "placa", "ssd", "solid state", "disco", "hd ", "fonte", "gabinete"], percent: 15 },
  { label: "Nobreaks e energia", terms: ["nobreak", "energia", "estabilizador", "ups", "bateria"], percent: 20 },
  { label: "Redes", terms: ["rede", "network", "switch", "roteador", "wireless", "access point", "firewall"], percent: 22 },
];
