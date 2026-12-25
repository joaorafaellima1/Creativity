/** Siglas que continuam em maiúsculas quando o nome do produto é ajustado. */
const acronyms = new Set([
  "HP", "HPE", "AOC", "ASUS", "APC", "SMS", "MSI", "ZTE", "TCL", "BTU", "LG", "MSI", "AMD", "USB", "HDMI", "SSD", "HD", "HDD", "LED", "LCD", "IPS", "VA", "TN", "FHD", "QHD", "UHD", "WQHD",
  "RAM", "DDR", "DDR4", "DDR5", "NVME", "PCIE", "SATA", "VGA", "DVI", "DP", "PS", "UPS", "POE", "SFP", "WIFI", "LTE", "NFC", "TV", "PC",
  "CPU", "GPU", "RGB", "OLED", "UTM", "VPN", "NAS", "SAN", "RAID", "ATX", "BR", "OS", "EE", "OC", "IN", "BT", "KVA", "VA", "GB", "TB", "MB",
]);
const lowerWords = new Set(["de", "da", "do", "das", "dos", "e", "com", "sem", "para", "por", "em", "a", "o"]);

/** Converte "MONITOR AOC 24 LED HDMI PRETO" em "Monitor AOC 24 LED HDMI Preto", mantendo códigos e siglas. */
export function prettyName(value) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  if (!text || text !== text.toUpperCase()) return text;
  return text.replace(/^NOTE\s/, "NOTEBOOK ").split(" ").map((word, index) => {
    if (!/^[A-ZÀ-Ý]+$/.test(word) || acronyms.has(word)) return word;
    const lower = word.toLowerCase();
    if (index > 0 && lowerWords.has(lower)) return lower;
    if (word.length <= 2) return word;
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }).join(" ");
}

const brandNoise = /\s+(INC\.?|CLIENT|PCS|NOTEBOOK|ENTERPRISE|DCG|BRASIL|DO BRASIL|LTDA\.?)$/i;

/** "HP INC." -> "HP", "DELL CLIENT" -> "Dell", "LENOVO PCS" -> "Lenovo". */
export function prettyBrand(value) {
  let name = String(value ?? "").trim();
  while (brandNoise.test(name)) name = name.replace(brandNoise, "");
  return prettyName(name);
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
