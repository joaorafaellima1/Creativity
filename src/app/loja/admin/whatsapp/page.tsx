import Link from "next/link";
import { chatPhone } from "@/lib/notify";
import { isAdmin } from "@/lib/store/admin";
import { listConversations } from "@/lib/store/storage";
import { sellerEnabled } from "@/lib/whatsapp/service";
import { isTest } from "@/lib/whatsapp/team";
import { sellerName } from "@/lib/whatsapp/seller";

export const dynamic = "force-dynamic";

const dateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

export default async function AdminWhatsappPage() {
  // O layout não protege pedidos diretos ao conteúdo da página; a conferência precisa estar aqui também.
  if (!(await isAdmin())) return null;
  const chats = await listConversations();
  const real = chats.filter((chat) => !isTest(chat));
  const totals = [
    ["Conversas", real.length],
    ["Precisam de você", real.filter((chat) => chat.attention).length],
    ["Reuniões pedidas", real.filter((chat) => chat.lead?.meeting).length],
    ["Com orçamento", real.filter((chat) => chat.quotes?.length).length],
  ] as const;
  return (
    <div>
      <h1 className="text-2xl font-semibold text-ink">WhatsApp</h1>
      <p className={`mt-3 rounded-md px-4 py-3 text-sm ${sellerEnabled() ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>{sellerEnabled() ? `${sellerName} está respondendo os clientes.` : `${sellerName} está desligada. As mensagens recebidas ficam gravadas, sem resposta automática.`}</p>
      <p className="mt-3 text-sm"><Link className="font-semibold text-blue-700 underline" href="/loja/admin/whatsapp/prova">Prova de vendas</Link></p>
      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {totals.map(([label, value]) => <div className="rounded-lg border border-line bg-white p-4" key={label}><dt className="text-sm text-neutral-700">{label}</dt><dd className="mt-1 text-2xl font-semibold text-ink">{value}</dd></div>)}
      </dl>
      {!chats.length ? (
        <p className="mt-6 rounded-lg border border-dashed border-line bg-white p-6 text-neutral-700">Nenhuma conversa ainda.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line rounded-lg border border-line bg-white">
          {chats.slice(0, 200).map((chat) => (
            <li key={chat.id}>
              <Link className="block px-4 py-3 hover:bg-blue-50/40" href={`/loja/admin/whatsapp/${chat.id}`}>
                <span className="flex flex-wrap items-baseline justify-between gap-2"><span className="font-semibold text-ink">{chat.lead?.company || chat.lead?.name || chat.name || chatPhone(chat)}{isTest(chat) && <span className="ml-2 rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-semibold text-neutral-800">Teste</span>}</span><span className="text-xs text-neutral-700">{dateTime(chat.updatedAt)}</span></span>
                {chat.attention && <span className="mt-1 block text-sm font-semibold text-amber-900">{chat.attention}</span>}
                <span className="mt-1 block truncate text-sm text-neutral-700">{chat.mode === "pessoa" ? "Com uma pessoa. " : ""}{chat.messages.at(-1)?.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
