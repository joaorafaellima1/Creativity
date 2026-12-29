/**
 * Fila do Instagram @creativitytecnologiabr: só entra aqui o que João aprovou e o Fiscal conferiu.
 * As artes ficam em public/social, em JPEG (único formato aceito pela Meta).
 * `prices`: preços que aparecem na arte ou na legenda (CNPJ, entrega no PR). Se a loja mudar, a publicação é segurada.
 */
export type SocialItem = {
  id: string;
  /** Dia da publicação, no horário de Brasília. */
  day: string;
  kind: "story" | "post";
  /** Uma imagem, ou de 2 a 10 em um post (carrossel). */
  images: string[];
  caption?: string;
  prices?: Record<string, number>;
};

export const socialQueue: SocialItem[] = [
  { id: "1230-equipe", day: "2026-12-30", kind: "story", images: ["1230-equipe.jpg"] },
  { id: "1231-checklist", day: "2026-12-31", kind: "story", images: ["1231-checklist.jpg"] },
  { id: "0101-ano", day: "2027-01-01", kind: "story", images: ["0101-ano.jpg"] },
  { id: "0102-notebook", day: "2027-01-02", kind: "story", images: ["0102-notebook.jpg"] },
  { id: "0103-nota", day: "2027-01-03", kind: "story", images: ["0103-nota.jpg"] },
  { id: "story-0104-monitor", day: "2027-01-04", kind: "story", images: ["story-0104-monitor.jpg"], prices: { AA13888: 401.01 } },
  { id: "story-0105-notebook", day: "2027-01-05", kind: "story", images: ["story-0105-notebook.jpg"], prices: { AA06271: 4423.06 } },
  { id: "post-0105", day: "2027-01-05", kind: "post", images: ["post-0105-1.jpg", "post-0105-2.jpg", "post-0105-3.jpg", "post-0105-4.jpg", "post-0105-5.jpg", "post-0105-6.jpg", "post-0105-7.jpg"], prices: { AA06271: 4423.06, AA13888: 401.01, AA23303: 507.26, L454807B: 1225.26, L535553B: 89.57 },
    caption: "5 itens para equipar a empresa em 2027, com o preço na tela:\n\n1. Notebook Samsung Galaxy Book4: R$ 4.423,06\n2. Monitor AOC 24\" Full HD: R$ 401,01\n3. Impressora de cupom Epson TM-T20X-II: R$ 507,26\n4. Multifuncional HP Laser 135w: R$ 1.225,26\n5. Teclado e mouse Logitech MK120: R$ 89,57\n\nPara comprar, toque no link da bio e chame no WhatsApp (43) 99686-9225 com o produto, a quantidade e o CNPJ.\n\nPreços de 29/12 para empresas com CNPJ e entrega no Paraná. Frete, impostos e estoque são confirmados no orçamento. O distribuidor emite a nota e entrega direto na empresa. Imagens ilustrativas; a tela do monitor mostra um sistema nosso com dados fictícios.\n\n#TecnologiaParaEmpresas #Londrina #Notebook #ComprasCorporativas" },
  { id: "story-0106-cupom", day: "2027-01-06", kind: "story", images: ["story-0106-cupom.jpg"], prices: { AA23303: 507.26 } },
  { id: "story-0107-hp", day: "2027-01-07", kind: "story", images: ["story-0107-hp.jpg"], prices: { L454807B: 1225.26 } },
  { id: "post-0107-kit", day: "2027-01-07", kind: "post", images: ["post-0107-kit.jpg"], prices: { AA48173: 3754.54, AA13888: 401.01, L535553B: 89.57 },
    caption: "Vai contratar em janeiro? A mesa completa sai por R$ 4.245,12:\n\n• Notebook Lenovo V15, 8 GB, SSD de 256 GB e Windows 11 Pro: R$ 3.754,54\n• Monitor AOC 24\" Full HD: R$ 401,01\n• Teclado e mouse Logitech MK120: R$ 89,57\n\nE vale não deixar para depois: a IDC prevê que o preço médio dos computadores no mundo suba 15,7% em 2027, por causa da falta de memória.\n\nQuantas mesas você precisa montar? Chame no WhatsApp pelo link da bio: (43) 99686-9225.\n\nPreços de 29/12 para empresas com CNPJ e entrega no Paraná. Frete, impostos e estoque são confirmados no orçamento. Imagens ilustrativas; a tela do monitor mostra um sistema nosso com dados fictícios.\n\n#Contratação #TecnologiaParaEmpresas #Londrina #ComprasCorporativas" },
  { id: "story-0108-kit", day: "2027-01-08", kind: "story", images: ["story-0108-kit.jpg"], prices: { AA48173: 3754.54, AA13888: 401.01, L535553B: 89.57 } },
  { id: "0109-memoria", day: "2027-01-09", kind: "story", images: ["0109-memoria.jpg"] },
  { id: "0110-frete", day: "2027-01-10", kind: "story", images: ["0110-frete.jpg"] },
  { id: "0111-teclado", day: "2027-01-11", kind: "story", images: ["0111-teclado.jpg"], prices: { L535553B: 89.57 } },
  { id: "0112-lenovo", day: "2027-01-12", kind: "story", images: ["0112-lenovo.jpg"], prices: { AA48173: 3754.54 } },
  { id: "0113-tela", day: "2027-01-13", kind: "story", images: ["0113-tela.jpg"] },
  { id: "0114-loja", day: "2027-01-14", kind: "story", images: ["0114-loja.jpg"], prices: { AA23303: 507.26, AA13888: 401.01 } },
  { id: "0115-diag", day: "2027-01-15", kind: "story", images: ["0115-diag.jpg"] },
  { id: "0116-backup", day: "2027-01-16", kind: "story", images: ["0116-backup.jpg"] },
  { id: "0117-instala", day: "2027-01-17", kind: "story", images: ["0117-instala.jpg"] },
];
