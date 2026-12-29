/** Siglas que continuam em maiúsculas quando o nome do produto é ajustado. */
const acronyms = new Set([
  "HP", "HPE", "AOC", "ASUS", "APC", "SMS", "MSI", "ZTE", "TCL", "BTU", "LG", "MSI", "AMD", "USB", "HDMI", "SSD", "HD", "HDD", "LED", "LCD", "IPS", "VA", "TN", "FHD", "QHD", "UHD", "WQHD",
  "RAM", "DDR", "DDR4", "DDR5", "NVME", "PCIE", "SATA", "VGA", "DVI", "DP", "PS", "UPS", "POE", "SFP", "WIFI", "LTE", "NFC", "TV", "PC",
  "CPU", "GPU", "RGB", "OLED", "UTM", "VPN", "NAS", "SAN", "RAID", "ATX", "BR", "OS", "EE", "OC", "IN", "BT", "KVA", "VA", "GB", "TB", "MB",
]);
const lowerWords = new Set(["de", "da", "do", "das", "dos", "e", "com", "sem", "para", "por", "em", "a", "o"]);

// A Ingram manda os nomes sem acento, e às vezes com a letra acentuada apagada ("PROTEO", "AVANADO").
const spelling = new Map(Object.entries({
  acessorio: "acessório", acessorios: "acessórios", acustica: "acústica", ajustavel: "ajustável", amplificad: "amplificador", avanado: "avançado", avancado: "avançado",
  balanca: "balança", bema: "Bematech", botao: "botão", cabeca: "cabeça", camera: "câmera", cameras: "câmeras", capacitico: "capacitivo", cartao: "cartão", codigo: "código", codido: "código",
  compativel: "compatível", conexao: "conexão", cromatico: "cromático", ergonomico: "ergonômico", expansao: "expansão", fotografico: "fotográfico",
  impressao: "impressão", instalacao: "instalação", kitde: "kit de", kyrby: "Kirby", padrao: "padrão", perpetua: "perpétua", peto: "preto", portatil: "portátil",
  preco: "preço", programavel: "programável", protecao: "proteção", proteo: "proteção", resolucao: "resolução", saida: "saída", seguranca: "segurança", serie: "série",
  termica: "térmica", termico: "térmico", video: "vídeo", audio: "áudio", eletrica: "elétrica", eletrico: "elétrico", optico: "óptico", otico: "óptico", basico: "básico", unico: "único", rapido: "rápido",
}));
const capitalize = (word) => word.charAt(0).toUpperCase() + word.slice(1);

/** Converte "MONITOR AOC 24 LED HDMI PRETO" em "Monitor AOC 24 LED HDMI Preto", mantendo códigos e siglas. */
export function prettyName(value) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  if (!text || text !== text.toUpperCase()) return text;
  return text
    .replace(/^NOTE\s/, "NOTEBOOK ")
    // A marca é PowerA; a Ingram escreve "POWER A" e às vezes repete o "A" do "PARA".
    .replace(/\bPOWER A\b/g, "PowerA")
    .replace(/\bPAR (?=NINTENDO|XBOX)/g, "PARA ")
    .split(" ").map((word, index) => {
    if (!/^[A-ZÀ-Ý]+$/.test(word) || acronyms.has(word)) return word;
    const lower = word.toLowerCase();
    if (index > 0 && lowerWords.has(lower)) return lower;
    if (word.length <= 2) return word;
    return capitalize(spelling.get(lower) ?? lower);
  }).join(" ");
}

// Nomes de cadastro da Ingram que não são a marca do produto.
const brandNames = [
  [/^HP(E)?\b.*|^HEWLETT PACKARD$/i, (_, enterprise) => (enterprise ? "HPE" : "HP")],
  [/^(EPSON|SAMSUNG|LENOVO|LG|LOGITECH|AOC|ACCO BRANDS)\b.*/i, "$1"],
];

const brandNoise = /\s+(INC\.?|CLIENT|PCS|NOTEBOOK|ENTERPRISE|DCG|BRASIL|DO BRASIL|LTDA\.?)$/i;

/** "HP INC." -> "HP", "DELL CLIENT" -> "Dell", "LENOVO PCS" -> "Lenovo". Usada também no filtro, onde cada cadastro da Ingram precisa continuar separado. */
export function prettyBrand(value) {
  let name = String(value ?? "").trim();
  while (brandNoise.test(name)) name = name.replace(brandNoise, "");
  return prettyName(name);
}

/** Marca mostrada no produto: "EPSON MAT PRINTER RJ" -> "Epson", "HP SUP UK TINTA PARA" -> "HP". */
export function productBrand(value) {
  let name = String(value ?? "").trim();
  for (const [pattern, brand] of brandNames) name = name.replace(pattern, brand);
  return prettyBrand(name);
}

/** Título da página do produto: nome com a marca, sem repetir a marca e sem cortar palavra no meio. */
export function productTitle(name, brand, limit = 70) {
  const text = String(name ?? "").trim();
  const words = (value) => ` ${String(value).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ")} `;
  const has = Boolean(brand) && words(text).includes(words(brand));
  const full = brand && !has ? `${text} ${brand}` : text;
  if (full.length <= limit) return full;
  const suffix = brand && !has ? ` ${brand}` : "";
  const cut = text.slice(0, limit - suffix.length + 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 1)).replace(/[\s,;:/-]+$/, "")}${suffix}`;
}
