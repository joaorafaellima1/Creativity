import type { SocialItem } from "@/data/social-queue";
import type { InstagramApi } from "@/lib/social/instagram";
import type { SocialState } from "@/lib/store/storage";

/** Publica a fila do dia. Recebe tudo pronto, para poder ser testado sem a Meta. */
export type PublisherDeps = {
  api: InstagramApi;
  /** Único perfil aceito: se o acesso for de outro, nada é publicado. */
  username: string;
  imageUrl(file: string): string;
  /** Preço e estoque de agora, na loja. */
  prices(skus: string[]): Promise<Map<string, { price: number | null; inStock: boolean }>>;
  claim(id: string, now: number, holdMs: number): Promise<SocialState | undefined>;
  save(id: string, change: Partial<SocialState>): Promise<unknown>;
  alert(item: SocialItem, reason: string): Promise<unknown>;
  now(): number;
  wait(ms: number): Promise<unknown>;
};

const FIRST_HOUR = 12;
const LAST_HOUR = 18;
const MAX_TRIES = 4;
const HOLD_MS = 9 * 60_000;

/** Das 12h às 18h de Brasília, só no próprio dia: o que passou não sai atrasado. */
export function dueItems(queue: SocialItem[], now: number) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now).map(({ type, value }) => [type, value]));
  const hour = Number(parts.hour);
  return hour >= FIRST_HOUR && hour < LAST_HOUR ? queue.filter((item) => item.day === `${parts.year}-${parts.month}-${parts.day}`) : [];
}

const cents = (value: number) => Math.round(value * 100);

/** Motivo para segurar a oferta, se o preço da arte não vale mais ou o produto acabou. */
export async function holdReason(item: SocialItem, prices: PublisherDeps["prices"]) {
  const expected = Object.entries(item.prices ?? {});
  if (!expected.length) return undefined;
  const current = await prices(expected.map(([sku]) => sku));
  const problems = expected.flatMap(([sku, price]) => {
    const found = current.get(sku);
    if (!found || found.price === null) return [`${sku} sem preço`];
    if (cents(found.price) !== cents(price)) return [`${sku} mudou de preço`];
    return found.inStock ? [] : [`${sku} sem estoque`];
  });
  return problems.length ? problems.join("; ") : undefined;
}

/** Imagem fica pronta em segundos; vídeo pode levar minutos. Se não der tempo, a próxima chamada continua do mesmo item. */
async function ready(deps: PublisherDeps, creationId: string, attempts = 15) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const status = await deps.api.status(creationId);
    if (status !== "IN_PROGRESS") return status;
    await deps.wait(2000);
  }
  return "IN_PROGRESS";
}

async function prepare(deps: PublisherDeps, account: string, item: SocialItem) {
  const caption: Record<string, string> = item.caption ? { caption: item.caption } : {};
  if (item.kind === "story") return deps.api.create(account, { media_type: "STORIES", image_url: deps.imageUrl(item.images[0]) });
  if (item.kind === "reels") {
    if (!item.video) throw new Error("Reels sem vídeo");
    return deps.api.create(account, { media_type: "REELS", video_url: deps.imageUrl(item.video), cover_url: deps.imageUrl(item.images[0]), share_to_feed: "true", ...caption });
  }
  if (item.images.length === 1) return deps.api.create(account, { image_url: deps.imageUrl(item.images[0]), ...caption });
  const children: string[] = [];
  for (const file of item.images) children.push(await deps.api.create(account, { image_url: deps.imageUrl(file), is_carousel_item: "true" }));
  for (const child of children) {
    const status = await ready(deps, child);
    if (status !== "FINISHED") throw new Error(`Imagem do carrossel: ${status}`);
  }
  return deps.api.create(account, { media_type: "CAROUSEL", children: children.join(","), ...caption });
}

async function publishOne(deps: PublisherDeps, account: string, item: SocialItem, state: SocialState) {
  const attempts = item.kind === "reels" ? 90 : undefined;
  let creationId = state.creationId;
  let status = creationId ? await ready(deps, creationId, attempts) : "";
  if (!creationId || status === "ERROR" || status === "EXPIRED") {
    creationId = await prepare(deps, account, item);
    // Guardado antes de publicar: se a resposta se perder, a próxima chamada confere este mesmo item em vez de criar outro.
    await deps.save(item.id, { creationId });
    status = await ready(deps, creationId, attempts);
  }
  const done = { doneAt: new Date(deps.now()).toISOString(), held: undefined, lastError: undefined, busyUntil: undefined };
  if (status === "PUBLISHED") return deps.save(item.id, done);
  if (status !== "FINISHED") throw new Error(`Preparação: ${status || "sem resposta"}`);
  const mediaId = await deps.api.publish(account, creationId);
  await deps.save(item.id, { ...done, mediaId });
}

export async function publishDue(queue: SocialItem[], deps: PublisherDeps) {
  const results: Record<string, "publicado" | "segurado" | "falhou"> = {};
  let account: string | undefined;
  for (const item of dueItems(queue, deps.now())) {
    const state = await deps.claim(item.id, deps.now(), HOLD_MS);
    if (!state || state.tries >= MAX_TRIES) continue;
    const alertOnce = async (reason: string) => {
      if (state.noticed) return;
      await deps.save(item.id, { noticed: true });
      await deps.alert(item, reason);
    };
    try {
      // Com o item já preparado, a oferta passou pela conferência; o preço é relido mesmo assim.
      const held = await holdReason(item, deps.prices);
      if (held) {
        await deps.save(item.id, { held, busyUntil: undefined });
        await alertOnce(`Publicação do Instagram segurada: ${held}`);
        results[item.id] = "segurado";
        continue;
      }
      if (!account) {
        const profile = await deps.api.account();
        if (profile.username !== deps.username || !profile.id) throw new Error("O acesso é de outro perfil do Instagram");
        account = profile.id;
      }
      await publishOne(deps, account, item, state);
      results[item.id] = "publicado";
    } catch (error) {
      const message = error instanceof Error ? error.message.slice(0, 120) : "erro";
      const tries = state.tries + 1;
      console.error(`[instagram] ${item.id} tentativa ${tries}:`, message);
      await deps.save(item.id, { tries, lastError: message, busyUntil: undefined });
      if (tries >= MAX_TRIES) await alertOnce("Publicação do Instagram não saiu depois de 4 tentativas");
      results[item.id] = "falhou";
    }
  }
  return results;
}
