/**
 * Fila do Instagram @creativitytecnologiabr: só entra aqui o que João aprovou e o Fiscal conferiu.
 * As artes ficam em public/social, em JPEG (único formato aceito pela Meta).
 * `prices`: preços que aparecem na arte ou na legenda (CNPJ, entrega no PR). Se a loja mudar, a publicação é segurada.
 */
export type SocialItem = {
  id: string;
  /** Dia da publicação, no horário de Brasília. */
  day: string;
  kind: "story" | "post" | "reels";
  /** Uma imagem, ou de 2 a 10 em um post (carrossel). No Reels, a capa. */
  images: string[];
  /** Só no Reels: MP4 em H.264 com áudio AAC. */
  video?: string;
  caption?: string;
  prices?: Record<string, number>;
};

export const socialQueue: SocialItem[] = [
  { id: "story-0104-monitor", day: "2026-12-30", kind: "story", images: ["story-0104-monitor.jpg"], prices: { AA13888: 401.01 } },
  { id: "1231-checklist", day: "2026-12-31", kind: "story", images: ["1231-checklist.jpg"] },
  { id: "post-1231-ano-novo", day: "2026-12-31", kind: "post", images: ["post-1231-ano-novo.jpg"],
    caption: "Feliz Ano Novo! 🎆\n\nObrigado a cada cliente, parceiro e amigo que esteve com a Creativity em 2026.\n\nQue 2027 traga saúde, paz e bons negócios para você, sua família e sua equipe. Conte com a gente.\n\n#FelizAnoNovo #Feliz2027 #Londrina" },
  { id: "0101-ano", day: "2027-01-01", kind: "story", images: ["0101-ano.jpg"] },
  { id: "0102-notebook", day: "2027-01-02", kind: "story", images: ["0102-notebook.jpg"] },
  { id: "0103-nota", day: "2027-01-03", kind: "story", images: ["0103-nota.jpg"] },
  { id: "1230-equipe", day: "2027-01-04", kind: "story", images: ["1230-equipe.jpg"] },
  { id: "post-0104", day: "2027-01-04", kind: "post", images: ["post-0104-1.jpg", "post-0104-2.jpg", "post-0104-3.jpg", "post-0104-4.jpg", "post-0104-5.jpg", "post-0104-6.jpg"],
    caption: "Um só parceiro de TI, da infraestrutura à inteligência.\n\nA Creativity é de Londrina e atende empresas em seis frentes:\n• Infraestrutura e gestão de TI\n• Segurança e continuidade\n• Cloud e Microsoft\n• Dados e Business Intelligence\n• IA e automação\n• Sistemas e integrações\n\nPrimeiro entendemos a operação. Depois implantamos com a sua equipe e acompanhamos a evolução.\n\nComece 2027 sabendo onde a sua TI precisa de atenção. Diagnóstico gratuito: creativity.eti.br/diagnostico\n\nAs telas de sistema são do nosso produto, com dados fictícios. Fotos ilustrativas.\n\n#Londrina #GestãoDeTI #TecnologiaParaEmpresas" },
  { id: "story-0105-notebook", day: "2027-01-05", kind: "story", images: ["story-0105-notebook.jpg"], prices: { AA06271: 4423.06 } },
  { id: "post-0105", day: "2027-01-05", kind: "post", images: ["post-0105-1.jpg", "post-0105-2.jpg", "post-0105-3.jpg", "post-0105-4.jpg", "post-0105-5.jpg", "post-0105-6.jpg", "post-0105-7.jpg"], prices: { AA06271: 4423.06, AA13888: 401.01, AA23303: 507.26, L454807B: 1225.26, L535553B: 89.57 },
    caption: "5 itens para equipar a empresa em 2027, com o preço na tela:\n\n1. Notebook Samsung Galaxy Book4: R$ 4.423,06\n2. Monitor AOC 24\" Full HD: R$ 401,01\n3. Impressora de cupom Epson TM-T20X-II: R$ 507,26\n4. Multifuncional HP Laser 135w: R$ 1.225,26\n5. Teclado e mouse Logitech MK120: R$ 89,57\n\nPara comprar, toque no link da bio e chame no WhatsApp (43) 99686-9225 com o produto, a quantidade e o CNPJ.\n\nPreços de 29/12 para empresas com CNPJ e entrega no Paraná. Frete, impostos e estoque são confirmados no orçamento. O distribuidor emite a nota e entrega direto na empresa. Imagens ilustrativas; a tela do monitor mostra um sistema nosso com dados fictícios.\n\n#TecnologiaParaEmpresas #Londrina #Notebook #ComprasCorporativas" },
  { id: "story-0106-cupom", day: "2027-01-06", kind: "story", images: ["story-0106-cupom.jpg"], prices: { AA23303: 507.26 } },
  { id: "reels-0106", day: "2027-01-06", kind: "reels", video: "reels-0106.mp4", images: ["reels-0106-capa.jpg"],
    caption: "Quantas horas sua equipe gasta montando relatório no Excel?\n\nFaça a conta: 3 pessoas × 4 horas por semana = cerca de 52 horas por mês.\n\nÉ um exemplo ilustrativo, não resultado de cliente. Troque pelos números da sua empresa na calculadora gratuita: creativity.eti.br/calculadora\n\n#Excel #GestãoFinanceira #Produtividade #GestãoEmpresarial" },
  { id: "story-0107-hp", day: "2027-01-07", kind: "story", images: ["story-0107-hp.jpg"], prices: { L454807B: 1225.26 } },
  { id: "post-0107-kit", day: "2027-01-07", kind: "post", images: ["post-0107-kit.jpg"], prices: { AA48173: 3754.54, AA13888: 401.01, L535553B: 89.57 },
    caption: "Vai contratar em janeiro? A mesa completa sai por R$ 4.245,12:\n\n• Notebook Lenovo V15, 8 GB, SSD de 256 GB e Windows 11 Pro: R$ 3.754,54\n• Monitor AOC 24\" Full HD: R$ 401,01\n• Teclado e mouse Logitech MK120: R$ 89,57\n\nE vale não deixar para depois: a IDC prevê que o preço médio dos computadores no mundo suba 15,7% em 2027, por causa da falta de memória.\n\nQuantas mesas você precisa montar? Chame no WhatsApp pelo link da bio: (43) 99686-9225.\n\nPreços de 29/12 para empresas com CNPJ e entrega no Paraná. Frete, impostos e estoque são confirmados no orçamento. Imagens ilustrativas; a tela do monitor mostra um sistema nosso com dados fictícios.\n\n#Contratação #TecnologiaParaEmpresas #Londrina #ComprasCorporativas" },
  { id: "story-0108-kit", day: "2027-01-08", kind: "story", images: ["story-0108-kit.jpg"], prices: { AA48173: 3754.54, AA13888: 401.01, L535553B: 89.57 } },
  { id: "post-0108", day: "2027-01-08", kind: "post", images: ["post-0108-1.jpg", "post-0108-2.jpg", "post-0108-3.jpg", "post-0108-4.jpg", "post-0108-5.jpg", "post-0108-6.jpg", "post-0108-7.jpg", "post-0108-8.jpg"],
    caption: "5 sinais de que sua empresa precisa de um painel de gestão:\n\n1. O relatório fica pronto quando a decisão já passou.\n2. Cada área traz um número diferente para a mesma pergunta.\n3. Só uma pessoa sabe atualizar a planilha.\n4. A reunião começa discutindo se o dado está certo.\n5. Para ver o mês, alguém precisa juntar vários arquivos.\n\nReconheceu dois ou mais? Vale olhar de onde vêm os seus dados antes de criar mais uma planilha.\n\nDiagnóstico gratuito: creativity.eti.br/diagnostico\n\nA tela do Creativity Ops Center usa dados fictícios.\n\n#PainelDeGestão #BusinessIntelligence #GestãoComDados" },
  { id: "0109-memoria", day: "2027-01-09", kind: "story", images: ["0109-memoria.jpg"] },
  { id: "0110-frete", day: "2027-01-10", kind: "story", images: ["0110-frete.jpg"] },
  { id: "0111-teclado", day: "2027-01-11", kind: "story", images: ["0111-teclado.jpg"], prices: { L535553B: 89.57 } },
  { id: "post-0111", day: "2027-01-11", kind: "post", images: ["post-0111-1.jpg"],
    caption: "Precisa de notebook, monitor, switch ou firewall para a empresa?\n\nNa loja da Creativity funciona assim:\n1. Você monta a lista no site.\n2. Nós confirmamos preço, estoque, frete e prazo.\n3. Depois da sua aprovação, o distribuidor emite a nota no CNPJ e entrega direto para a sua empresa.\n\nSe precisar, a nossa equipe também cuida da instalação e da configuração.\n\nVenda exclusiva para empresas com CNPJ. Produtos e preços da imagem são de exemplo.\n\nMonte seu orçamento: creativity.eti.br/loja\n\n#TecnologiaParaEmpresas #Londrina #ComprasCorporativas" },
  { id: "0112-lenovo", day: "2027-01-12", kind: "story", images: ["0112-lenovo.jpg"], prices: { AA48173: 3754.54 } },
  { id: "0113-tela", day: "2027-01-13", kind: "story", images: ["0113-tela.jpg"] },
  { id: "post-0113", day: "2027-01-13", kind: "post", images: ["post-0113-1.jpg", "post-0113-2.jpg", "post-0113-3.jpg", "post-0113-4.jpg", "post-0113-5.jpg"],
    caption: "O que automatizar primeiro na sua empresa? Faça três perguntas sobre cada tarefa:\n\n1. A regra é sempre a mesma?\n2. Acontece muito e toma tempo?\n3. O que acontece se der errado?\n\nSe a regra está clara, o volume é alto e a falha tem dono, é um bom começo.\n\nOs números das imagens são exemplos. Para estimar quanto custam os relatórios manuais na sua empresa, use a calculadora gratuita: creativity.eti.br/calculadora\n\nQual tarefa você tiraria da mão da equipe primeiro?\n\n#Automação #Produtividade #GestãoEmpresarial" },
  { id: "0114-loja", day: "2027-01-14", kind: "story", images: ["0114-loja.jpg"], prices: { AA23303: 507.26, AA13888: 401.01 } },
  { id: "0115-diag", day: "2027-01-15", kind: "story", images: ["0115-diag.jpg"] },
  { id: "post-0115", day: "2027-01-15", kind: "post", images: ["post-0115-1.jpg", "post-0115-2.jpg", "post-0115-3.jpg", "post-0115-4.jpg", "post-0115-5.jpg", "post-0115-6.jpg", "post-0115-7.jpg", "post-0115-8.jpg"],
    caption: "Contratar um projeto de TI sem saber o que vai receber é um risco. Por isso trabalhamos em seis etapas, cada uma com uma entrega:\n\n1. Diagnóstico: a lista dos problemas que exigem ação.\n2. Estratégia: um plano com prioridades e dependências.\n3. Implementação: a solução validada e documentada.\n4. Adoção: uma equipe pronta para usar e manter.\n5. Gestão: indicadores e responsáveis definidos.\n6. Evolução: as próximas melhorias em ordem.\n\nAs telas do carrossel são exemplos ilustrativos.\n\nPara começar, responda ao diagnóstico gratuito de 12 perguntas: creativity.eti.br/diagnostico\n\n#GestãoDeTI #ProjetosDeTI #Londrina" },
  { id: "0116-backup", day: "2027-01-16", kind: "story", images: ["0116-backup.jpg"] },
  { id: "0117-instala", day: "2027-01-17", kind: "story", images: ["0117-instala.jpg"] },
  { id: "post-0118", day: "2027-01-18", kind: "post", images: ["post-0118-1.jpg", "post-0118-2.jpg", "post-0118-3.jpg", "post-0118-4.jpg", "post-0118-5.jpg"],
    caption: "Distribuidora pode ter os dois problemas ao mesmo tempo: item que falta e item que sobra.\n\nTrês coisas para olhar toda semana:\n1. O que acaba antes de o fornecedor entregar.\n2. O que tem estoque para dias demais, prendendo dinheiro.\n3. Valor em estoque, cobertura, falta de itens e entregas no prazo.\n\nO painel das imagens é um exemplo do nosso site, com dados fictícios. Mude o período e a filial em creativity.eti.br/segmentos/distribuidores\n\nHoje, de onde sai essa informação na sua empresa?\n\n#Distribuidora #GestãoDeEstoque #BusinessIntelligence" },
  { id: "post-0120", day: "2027-01-20", kind: "post", images: ["post-0120-1.jpg", "post-0120-2.jpg", "post-0120-3.jpg", "post-0120-4.jpg", "post-0120-5.jpg", "post-0120-6.jpg"],
    caption: "Quatro cuidados de segurança que toda empresa deveria conferir:\n\n1. Verificação em duas etapas, começando por e-mail e banco.\n2. Backup com uma cópia fora da empresa.\n3. Teste de restauração todo mês.\n4. Bloqueio dos acessos de quem saiu.\n\nNenhum deles garante que nada vai acontecer. Juntos, reduzem o risco e o tempo parado.\n\nAs telas são exemplos ilustrativos.\n\nQuantos dos quatro você já faz? Veja três prioridades para a sua TI no diagnóstico gratuito: creativity.eti.br/diagnostico\n\n#SegurançaDaInformação #Backup #GestãoDeTI" },
  { id: "post-0122", day: "2027-01-22", kind: "post", images: ["post-0122-1.jpg"],
    caption: "Sua TI só aparece quando quebra?\n\nDisco cheio e notebook falhando muitas vezes dão sinais antes. Arquivo que some só volta se houver cópia. A diferença está em cuidar disso antes.\n\nResponda a 12 perguntas e veja por onde começar. É gratuito: creativity.eti.br/diagnostico\n\n#GestãoDeTI #SuporteDeTI #Londrina" },
  { id: "post-0125", day: "2027-01-25", kind: "post", images: ["post-0125-1.jpg", "post-0125-2.jpg", "post-0125-3.jpg", "post-0125-4.jpg", "post-0125-5.jpg"],
    caption: "O que as notas fiscais da sua empresa já contam:\n\n1. Quanto vendeu e quanto comprou em cada mês.\n2. Quais clientes pesam mais nas vendas.\n3. Que parcelas vencem e quando.\n\nNo Creativity Ops Center, você envia os XMLs das notas e vê tudo isso em painéis, dentro do Azure da própria empresa. Ele não busca as notas na SEFAZ e não substitui a contabilidade.\n\nQuer ver uma demonstração? Chame no WhatsApp pelo link da bio: (43) 99686-9225.\n\nAs telas usam dados fictícios.\n\n#NotaFiscal #GestãoFinanceira #BusinessIntelligence #Londrina" },
  { id: "post-0127", day: "2027-01-27", kind: "post", images: ["post-0127-1.jpg", "post-0127-2.jpg", "post-0127-3.jpg", "post-0127-4.jpg", "post-0127-5.jpg"],
    caption: "Sua empresa ainda tem computador com Windows 10?\n\nO suporte normal da Microsoft terminou em 14/10/2025. O computador continua ligando, mas sem correção de segurança gratuita para empresas. São três caminhos:\n\n1. Atualizar de graça para o Windows 11, se a máquina atender aos requisitos.\n2. Trocar a máquina que não atende.\n3. Pagar a proteção extra da Microsoft enquanto planeja a troca.\n\nFazemos o levantamento sem custo. Mande no WhatsApp a quantidade, o modelo, a idade aproximada e o uso de cada computador: link na bio, (43) 99686-9225.\n\nValores da proteção extra: tabela da Microsoft em dólar, sem impostos, consultada em 29/12/2026. O levantamento das imagens é um exemplo.\n\n#Windows11 #SegurançaDaInformação #TecnologiaParaEmpresas #Londrina" },
  { id: "post-0129", day: "2027-01-29", kind: "post", images: ["post-0129-1.jpg"],
    caption: "Se você pudesse abrir um único número toda segunda-feira, qual seria?\n\nA. Margem de cada produto\nB. Cliente que parou de comprar\nC. Estoque parado há meses\nD. O que vence nesta semana\n\nEscreva a letra nos comentários. Se quiser ver como esse painel ficaria com os dados da sua empresa, chame no WhatsApp pelo link da bio: (43) 99686-9225.\n\n#GestãoEmpresarial #BusinessIntelligence #Londrina" },
];
