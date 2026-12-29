import { createHash } from "node:crypto";
import { company } from "@/config/company";
import { socialQueue, type SocialItem } from "@/data/social-queue";
import { instagramApi, refreshInstagramToken } from "@/lib/social/instagram";
import { publishDue } from "@/lib/social/publisher";
import { quoteSnapshot } from "@/lib/store/catalog";
import { claimSocial, dayOf, getSocialToken, listSocial, saveSocial, saveSocialToken } from "@/lib/store/storage";
import { notifyTeam } from "@/lib/whatsapp/service";

export const INSTAGRAM_USERNAME = "creativitytecnologiabr";
const WEEK = 7 * 24 * 3600_000;

/** Acesso atual. O cadastrado na Hostinger vale 60 dias; o site renova toda semana e guarda o novo fora do repositório. */
async function currentToken(now: number) {
  const initial = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
  if (!initial || process.env.INSTAGRAM_PUBLISHER?.trim() === "off") return undefined;
  const seed = createHash("sha256").update(initial).digest("hex");
  const saved = await getSocialToken();
  if (saved?.seed !== seed) {
    await saveSocialToken({ seed, token: initial, refreshedAt: now });
    return initial;
  }
  if (now - saved.refreshedAt < WEEK) return saved.token;
  try {
    const token = await refreshInstagramToken(saved.token);
    await saveSocialToken({ seed, token, refreshedAt: now });
    return token;
  } catch (error) {
    console.error("[instagram] acesso não renovado:", error instanceof Error ? error.message.slice(0, 100) : "erro");
    return saved.token;
  }
}

const alertTeam = (item: SocialItem, reason: string) =>
  notifyTeam({ subject: reason, html: `<p>${reason}.</p><p>Item: ${item.id}, dia ${item.day}.</p>`, who: "Instagram da Creativity", reason, details: item.id, url: `${company.siteUrl}/loja/admin` });

export async function runSocial() {
  const token = await currentToken(Date.now());
  if (!token) return undefined;
  return publishDue(socialQueue, {
    api: instagramApi(token),
    username: INSTAGRAM_USERNAME,
    imageUrl: (file) => `${company.siteUrl}/social/${file}`,
    prices: (skus) => quoteSnapshot(skus, "PR"),
    claim: claimSocial,
    save: saveSocial,
    alert: alertTeam,
    now: Date.now,
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  });
}

let checked: { at: number; result: string } | undefined;

/** Situação para conferência: se o acesso é do perfil certo e o que já saiu. Consulta a Meta no máximo a cada 5 minutos. */
export async function socialStatus(now = Date.now()) {
  if (!checked || now - checked.at > 5 * 60_000) {
    const token = await currentToken(now);
    const result = !token ? "desligado" : await instagramApi(token).account().then(({ username }) => (username === INSTAGRAM_USERNAME ? "ligado" : "outro_perfil"), () => "acesso_recusado");
    checked = { at: now, result };
  }
  const states = await listSocial();
  const today = dayOf(now);
  return {
    conta: checked.result,
    publicados: socialQueue.filter((item) => states[item.id]?.doneAt).map((item) => item.id),
    pendentes: socialQueue.filter((item) => item.day <= today && !states[item.id]?.doneAt).map((item) => ({ id: item.id, situacao: states[item.id]?.held ? "segurado" : states[item.id]?.lastError ? "falhou" : "aguardando" })),
    proximo: socialQueue.find((item) => item.day > today)?.id,
  };
}
