import { company } from "@/config/company";
import { socialQueue, type SocialItem } from "@/data/social-queue";
import { instagramApi } from "@/lib/social/instagram";
import { publishDue } from "@/lib/social/publisher";
import { quoteSnapshot } from "@/lib/store/catalog";
import { claimSocial, dayOf, listSocial, saveSocial } from "@/lib/store/storage";
import { notifyTeam } from "@/lib/whatsapp/service";

export const INSTAGRAM_USERNAME = "creativitytecnologiabr";
/** Conta profissional na Meta, como aparece no portfólio "Creativity Tecnologia". */
const INSTAGRAM_ACCOUNT = "17841432193729331";

/** Token do usuário do sistema da empresa, que não vence. */
function instagram() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
  return token && process.env.INSTAGRAM_PUBLISHER?.trim() !== "off" ? instagramApi(token, INSTAGRAM_ACCOUNT) : undefined;
}

const alertTeam = (item: SocialItem, reason: string) =>
  notifyTeam({ subject: reason, html: `<p>${reason}.</p><p>Item: ${item.id}, dia ${item.day}.</p>`, who: "Instagram da Creativity", reason, details: item.id, url: `${company.siteUrl}/loja/admin` });

export async function runSocial() {
  const api = instagram();
  if (!api) return undefined;
  return publishDue(socialQueue, {
    api,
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
    const api = instagram();
    const result = !api ? "desligado" : await api.account().then(({ username }) => (username === INSTAGRAM_USERNAME ? "ligado" : "outro_perfil"), () => "acesso_recusado");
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
