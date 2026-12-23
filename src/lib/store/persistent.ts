import path from "node:path";
import { createDiskCache } from "@/lib/store/disk-cache.mjs";
import { dataDir } from "@/lib/store/storage";

export const HOUR = 3600_000;

/** Catálogos e filtros da Ingram. Preço e estoque não entram aqui: são sempre consultados na hora. */
export const catalogStore = createDiskCache({ dir: () => path.join(dataDir(), "cache", "catalogo") });

/** Fotos e fichas do Icecat, inclusive a informação de que um produto não tem foto. */
export const icecatStore = createDiskCache({ dir: () => path.join(dataDir(), "cache", "icecat"), maxFiles: 5000 });
