/**
 * Páginas de compra por tipo de produto, para quem pesquisa no Google (ex.: "switch poe", "impressora térmica").
 * Dados e funções puras em .mjs para teste direto com node --test. Textos sem preço nem prazo: eles mudam.
 */

export const storeCollections = [
  {
    slug: "notebook-para-empresa",
    label: "Notebooks para empresa",
    title: "Notebook para empresa com CNPJ",
    description: "Notebooks corporativos ASUS, Lenovo, Samsung e outras marcas com preço e estoque atualizados. Compra com CNPJ, nota fiscal e entrega em todo o Brasil.",
    intro: "Compare modelos em estoque, com o preço já na tela. Diga quantas máquinas a sua empresa precisa e receba o orçamento com frete e prazo por escrito.",
    want: "notebooks",
    queries: ["notebook"],
    match: /^notebook\b/i,
    tips: [
      { title: "Uso de escritório", text: "Planilhas, e-mail, navegador e sistema de gestão pedem pelo menos 8 GB de memória. Com muitas abas e videochamadas abertas, prefira 16 GB." },
      { title: "Windows incluso ou não", text: "Modelos \"sem OS\" vêm sem Windows e custam menos, mas a licença precisa entrar na conta. Para gerenciar as máquinas da empresa, o indicado é o Windows 11 Pro." },
      { title: "Armazenamento", text: "Confira se é SSD. 256 GB atendem quem guarda arquivos na nuvem ou no servidor; 512 GB dão folga para arquivos locais." },
    ],
  },
  {
    slug: "monitor-para-escritorio",
    label: "Monitores para escritório",
    title: "Monitor para escritório e empresa",
    description: "Monitores AOC, LG, Samsung, Dell e HP para escritório com preço e estoque atualizados. Compra com CNPJ, nota fiscal e entrega em todo o Brasil.",
    intro: "De telas de entrada a monitores com ajuste de altura, com preço e estoque atualizados. Serve para montar estações novas ou colocar a segunda tela da equipe.",
    want: "monitores",
    queries: ["monitor"],
    match: /^(tanca )?(monitor|mnt|mon)\b/i,
    tips: [
      { title: "Tamanho", text: "24 polegadas com resolução Full HD é a medida mais comum para mesa de escritório. 27 polegadas ajudam quem trabalha com planilhas grandes." },
      { title: "Conexão", text: "Veja as saídas do computador antes de escolher: HDMI, DisplayPort ou VGA. Se não combinar, será preciso um adaptador." },
      { title: "Ajuste de altura", text: "Para quem passa o dia na frente da tela, o ajuste de altura facilita manter o monitor na linha dos olhos." },
    ],
  },
  {
    slug: "switch-poe-24-portas",
    label: "Switches PoE e 24 portas",
    title: "Switch PoE e switch 24 portas",
    description: "Switch PoE, switch 24 e 48 portas Ubiquiti UniFi, Aruba e HPE com preço e estoque atualizados. Compra com CNPJ, nota fiscal e entrega em todo o Brasil.",
    intro: "Switches gerenciáveis UniFi, Aruba e HPE de 8 a 48 portas, com e sem PoE. Se tiver dúvida sobre o modelo, mande a lista de equipamentos da rede e nós indicamos.",
    want: "switches",
    queries: ["switch poe", "switch", "switch 24"],
    match: /^(?!.*(nintendo|supply|joy-?con)).*(\b(switch|swch)\b|^hpe nw cw \d{4} \d+g)/i,
    tips: [
      { title: "Quando usar PoE", text: "O PoE leva energia pelo próprio cabo de rede. É o que alimenta câmeras IP, telefones IP e pontos de Wi-Fi sem tomada por perto." },
      { title: "Potência total", text: "Some o consumo dos aparelhos ligados por PoE e compare com a potência PoE do switch. Número de portas sozinho não garante energia para todas." },
      { title: "Quantidade de portas", text: "Conte computadores, impressoras, câmeras e pontos de Wi-Fi e deixe algumas portas livres para crescer." },
    ],
  },
  {
    slug: "impressora-termica",
    label: "Impressoras térmicas",
    title: "Impressora térmica de cupom e etiqueta",
    description: "Impressora térmica de cupom Epson, Elgin e Tanca e impressora de etiquetas com preço e estoque atualizados. Compra com CNPJ e nota fiscal.",
    intro: "Impressoras de cupom para caixa, balcão e cozinha e impressoras de etiquetas, com preço e estoque atualizados. Para várias lojas ou caixas, peça o orçamento da quantidade toda.",
    want: "impressoras térmicas",
    queries: ["impressora termica"],
    match: /(impressora).*(t[eé]rmica|cupom?\b)/i,
    tips: [
      { title: "Cupom ou etiqueta", text: "Impressora de cupom usa bobina, em geral de 80 mm. Para código de barras e etiqueta de produto, escolha um modelo de etiquetas." },
      { title: "Conexão", text: "USB liga a um computador só. Com porta de rede (Ethernet), a impressora pode atender mais de um caixa ou ficar na cozinha." },
      { title: "Sistema do caixa", text: "Antes de comprar, confirme com o fornecedor do seu sistema de vendas quais modelos ele aceita." },
    ],
  },
  {
    slug: "nobreak-para-empresa",
    label: "Nobreaks para empresa",
    title: "Nobreak para empresa e servidor",
    description: "Nobreaks SMS, APC e Eaton para computadores, caixas, rede e servidores, com preço e estoque atualizados. Compra com CNPJ, nota fiscal e entrega em todo o Brasil.",
    intro: "Do nobreak de um computador ao modelo para rack de servidores, com preço e estoque atualizados. Mande a lista do que vai ligado nele e nós conferimos a potência.",
    want: "nobreaks",
    queries: ["nobreak"],
    match: /^nobreak\b/i,
    tips: [
      { title: "Potência", text: "Some os watts de tudo o que ficará ligado e deixe folga. VA e watts não são a mesma coisa: confira os dois na ficha do produto." },
      { title: "Tensão", text: "Veja a tensão de entrada e de saída. Modelos com saída 115 V não servem para equipamento que só aceita 220 V." },
      { title: "Servidores", text: "Para servidor, compare modelos de onda senoidal e o tempo de bateria necessário para desligar tudo com segurança." },
    ],
  },
  {
    slug: "access-point-wifi-empresa",
    label: "Access points e Wi-Fi",
    title: "Access point UniFi e Wi-Fi para empresa",
    description: "Access point Ubiquiti UniFi U6+, U7 e U6 Mesh e Aruba Instant On com preço e estoque atualizados. Compra com CNPJ, nota fiscal e entrega em todo o Brasil.",
    intro: "Pontos de acesso UniFi e Aruba para escritório, loja, depósito e área externa. Conte o tamanho do lugar e quantas pessoas usam a rede, e nós indicamos o modelo e a quantidade.",
    want: "access points",
    queries: ["access point", "instant on"],
    match: /^(?!.*(switch|supply)).*(\baccess point\b|\bap-?\d{2,3}[a-z]*\b|\bunified ap\b)/i,
    tips: [
      { title: "Quantidade", text: "Parede, laje e estoque alto seguram o sinal. Dois pontos bem colocados costumam cobrir melhor que um só mais potente." },
      { title: "Alimentação", text: "A maioria é alimentada por PoE. Confira se o switch tem portas PoE ou se será preciso um injetor." },
      { title: "Área externa", text: "Para pátio ou estacionamento, escolha um modelo indicado para uso externo." },
    ],
  },
];

export const collectionPath = (collection) => `/loja/${collection.slug}`;
export const findCollection = (slug) => storeCollections.find((collection) => collection.slug === slug);

/** Página de compra a que o produto pertence, pelo nome. */
export const collectionOf = (product) => storeCollections.find((collection) => collection.match.test(String(product.name ?? "").trim()));

/** Junta as buscas, tira repetidos e o que não é do tipo, e mostra do menor preço para o maior (sem preço no fim). */
export function collectionProducts(collection, lists, limit = 24) {
  const seen = new Set();
  return lists.flat().filter((product) => {
    const keys = [String(product.sku).toUpperCase(), String(product.name ?? "").toLowerCase().replace(/\W+/g, " ").trim()];
    if (collectionOf(product) !== collection || keys.some((key) => seen.has(key))) return false;
    keys.forEach((key) => seen.add(key));
    return true;
  }).sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || 0).slice(0, limit);
}

/** Mensagem pronta do WhatsApp. O código deixa quem atende achar o item certo. */
export function buyMessage(product, url) {
  const code = product.vendorPartNumber && product.vendorPartNumber !== product.sku ? `${product.sku} / ${product.vendorPartNumber}` : product.sku;
  return `Olá! Quero comprar para a minha empresa: ${product.name} (código ${code}).\n${url}\nQuantidade: `;
}

/**
 * Dados do produto para o Google. Preço só entra quando existe e há estoque.
 * @param {Record<string, any>} product
 * @param {{ url: string, images?: string[], summary?: string }} options
 */
export function productSchema(product, { url, images = [], summary }) {
  const inStock = product.stock?.status === "disponivel";
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    url,
    ...(images.length ? { image: images.slice(0, 5) } : {}),
    ...(summary || product.description ? { description: summary || product.description } : {}),
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
    ...(product.vendorPartNumber ? { mpn: product.vendorPartNumber } : {}),
    ...(/^\d{8}$|^\d{12,14}$/.test(product.upc ?? "") ? { gtin: product.upc } : {}),
    ...(typeof product.price === "number" && inStock ? {
      offers: {
        "@type": "Offer",
        url,
        price: product.price.toFixed(2),
        priceCurrency: "BRL",
        availability: "https://schema.org/InStock",
        itemCondition: "https://schema.org/NewCondition",
        eligibleCustomerType: "http://purl.org/goodrelations/v1#Business",
      },
    } : {}),
  };
}
