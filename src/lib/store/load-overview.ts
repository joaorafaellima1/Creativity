import { buildOverview } from "@/lib/store/overview";
import { dayOf, listContacts, listConversations, listQuotes, listVisits, quoteTotals } from "@/lib/store/storage";
import { isTeam } from "@/lib/whatsapp/team";

export async function loadOverview() {
  const [quotes, contacts, chats, visits] = await Promise.all([listQuotes(), listContacts(), listConversations(), listVisits()]);
  return buildOverview({ quotes, contacts, chats, visits, totals: quoteTotals, dayOf, isTest: (phone) => isTeam(phone, process.env.WHATSAPP_NOTIFY_TO) });
}
