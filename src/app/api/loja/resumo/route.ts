import { NextResponse } from "next/server";
import { company } from "@/config/company";
import { loadOverview } from "@/lib/store/load-overview";
import { dailyFields, dailyText } from "@/lib/store/overview";
import { claimDaily, dailySent, dayOf, listConversations } from "@/lib/store/storage";
import { dailyTemplate, sendTemplate, sendText, whatsappConfig } from "@/lib/whatsapp/cloud-api";
import { windowOpen } from "@/lib/whatsapp/engine";
import { teamPhone } from "@/lib/whatsapp/team";

export const dynamic = "force-dynamic";

/**
 * Resumo diário no WhatsApp da equipe, chamado pela tarefa agendada da Hostinger.
 * Não precisa de senha: só envia para WHATSAPP_NOTIFY_TO, uma vez por dia, das 8h às 11h, e a resposta não traz dados.
 */
export async function POST() {
  const answer = (status: string) => NextResponse.json({ status });
  const config = whatsappConfig();
  const phone = teamPhone(process.env.WHATSAPP_NOTIFY_TO);
  if (process.env.STORE_DAILY_SUMMARY?.trim() === "off" || !config || !phone) return answer("desligado");
  const now = Date.now();
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit" }).format(now));
  if (hour < 8 || hour >= 11) return answer("fora_do_horario");
  const day = dayOf(now);
  try {
    if (!(await claimDaily(day))) return answer("ja_tratado");
    const fields = dailyFields(await loadOverview(), day);
    const chat = (await listConversations()).find((entry) => teamPhone(entry.phone) === phone);
    if (chat && windowOpen(chat)) await sendText(config, { phone }, dailyText(fields, `${company.siteUrl}/loja/admin`));
    else await sendTemplate(config, { phone }, fields, dailyTemplate);
    await dailySent();
    return answer("enviado");
  } catch (error) {
    console.error("[resumo] não enviado:", error instanceof Error ? error.message.slice(0, 100) : "erro");
    return answer("falhou");
  }
}
