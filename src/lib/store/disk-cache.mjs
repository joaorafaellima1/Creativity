/**
 * Cache em disco com atualização em segundo plano. Arquivo .mjs para ser testado direto com node --test.
 *
 * A hospedagem desliga o processo do Node depois de 5 minutos sem visitas, e tudo o que está só em memória
 * se perde. Guardando também em disco, a primeira visita depois da pausa não espera a Ingram de novo.
 */
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const RETRY_MS = 60_000;
const MEMORY_ITEMS = 300;

/** @param {{ dir: () => string, maxFiles?: number }} options */
export function createDiskCache({ dir, maxFiles = 600 }) {
  /** @type {Map<string, { at: number, value: any }>} */
  const memory = new Map();
  /** @type {Map<string, Promise<any>>} */
  const loading = new Map();
  /** @type {Map<string, number>} */
  const failedAt = new Map();
  let writes = 0;

  const fileFor = (/** @type {string} */ key) => path.join(dir(), `${createHash("sha1").update(key).digest("hex")}.json`);

  function remember(/** @type {string} */ key, /** @type {{ at: number, value: any }} */ entry) {
    memory.delete(key);
    memory.set(key, entry);
    if (memory.size > MEMORY_ITEMS) memory.delete(/** @type {string} */ (memory.keys().next().value));
  }

  async function read(/** @type {string} */ key) {
    const hit = memory.get(key);
    if (hit) return hit;
    try {
      const saved = JSON.parse(await readFile(fileFor(key), "utf8"));
      if (saved?.key !== key || typeof saved.at !== "number") return undefined;
      const entry = { at: saved.at, value: saved.value };
      remember(key, entry);
      return entry;
    } catch {
      return undefined;
    }
  }

  /** Apaga os arquivos mais antigos quando a pasta passa do limite. */
  async function prune() {
    const names = (await readdir(dir())).filter((name) => /^[0-9a-f]{40}\.json$/.test(name));
    if (names.length <= maxFiles) return;
    const files = await Promise.all(names.map(async (name) => ({ name, time: (await stat(path.join(dir(), name))).mtimeMs })));
    files.sort((a, b) => a.time - b.time);
    await Promise.all(files.slice(0, names.length - maxFiles).map(({ name }) => unlink(path.join(dir(), name))));
  }

  async function write(/** @type {string} */ key, /** @type {{ at: number, value: any }} */ entry) {
    try {
      await mkdir(dir(), { recursive: true });
      const target = fileFor(key);
      const temp = `${target}.${randomUUID()}.tmp`;
      await writeFile(temp, JSON.stringify({ key, ...entry }), "utf8");
      await rename(temp, target);
      writes += 1;
      if (writes % 50 === 1) await prune();
    } catch (error) {
      // Sem disco, a loja continua funcionando só com a memória.
      console.error("[loja] cache em disco", error);
    }
  }

  /**
   * Devolve o valor guardado. Até freshMs, usa direto. Entre freshMs e staleMs, usa o antigo e atualiza em
   * segundo plano. Depois disso, espera o valor novo. keep decide se o resultado merece ser guardado.
   * @template T
   * @param {string} key
   * @param {{ freshMs: number, staleMs?: number, load: () => Promise<T>, keep?: (value: T) => boolean }} options
   * @returns {Promise<T>}
   */
  async function get(key, { freshMs, staleMs = freshMs, load, keep = () => true }) {
    const entry = await read(key);
    const age = entry ? Date.now() - entry.at : Infinity;
    if (entry && age >= 0 && age < freshMs) return entry.value;

    const refresh = () => {
      const running = loading.get(key);
      if (running) return running;
      const task = (async () => {
        try {
          const value = await load();
          if (keep(value)) {
            const next = { at: Date.now(), value };
            remember(key, next);
            await write(key, next);
          }
          failedAt.delete(key);
          return value;
        } catch (error) {
          failedAt.set(key, Date.now());
          throw error;
        } finally {
          loading.delete(key);
        }
      })();
      loading.set(key, task);
      return task;
    };

    if (entry && age >= 0 && age < staleMs) {
      if (Date.now() - (failedAt.get(key) ?? 0) > RETRY_MS) refresh().catch((error) => console.error("[loja] atualização em segundo plano", error));
      return entry.value;
    }
    return refresh();
  }

  return { get };
}
