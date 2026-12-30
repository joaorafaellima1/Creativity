import Link from "next/link";
import { notFound } from "next/navigation";
import { chatPhone } from "@/lib/notify";
import { isAdmin } from "@/lib/store/admin";
import { getConversation } from "@/lib/store/storage";
import { whatsappConfig } from "@/lib/whatsapp/cloud-api";
import { windowOpen } from "@/lib/whatsapp/engine";
import { sellerName } from "@/lib/whatsapp/seller";
import { sellerEnabled } from "@/lib/whatsapp/service";
import { removeChat, retryChat, setChatMode, setChatTest } from "../../actions";
import { ReplyForm } from "./ReplyForm";

export const dynamic = "force-dynamic";

const dateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
const button = "cursor-pointer rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink hover:border-blue-700 hover:text-blue-700";

export default async function AdminChatPage({ params }: { params: Promise<{ id: string }> }) {
  // O layout não protege pedidos diretos ao conteúdo da página; a conferência precisa estar aqui também.
  if (!(await isAdmin())) return null;
  const chat = await getConversation((await params).id);
  if (!chat) notFound();
  const { lead } = chat;
  const facts = [["Telefone", chatPhone(chat)], ["Nome", lead?.name ?? chat.name], ["Empresa", lead?.company], ["E-mail", lead?.email], ["Necessidade", lead?.need], ["Reunião pedida", lead?.meeting], ["Orçamentos", chat.quotes?.join(", ")], ["Resumo", lead?.summary], ["Último erro", chat.lastError]].filter(([, value]) => value);
  const human = chat.mode === "pessoa";
  return (
    <div>
      <Link className="text-sm font-semibold text-blue-700 underline" href="/loja/admin/whatsapp">Todas as conversas</Link>
      <h1 className="mt-3 text-2xl font-semibold text-ink">{lead?.company || lead?.name || chat.name || chatPhone(chat)}</h1>
      {chat.attention && <p className="mt-3 rounded-md bg-amber-50 px-4 py-3 text-amber-900">{chat.attention}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <p className="text-sm text-neutral-700">{human ? "Uma pessoa está atendendo." : `${sellerName} está atendendo.`}</p>
        <form action={setChatMode}><input name="id" type="hidden" value={chat.id} /><input name="mode" type="hidden" value={human ? "ia" : "pessoa"} /><button className={button} type="submit">{human ? `Devolver para ${sellerName}` : "Assumir conversa"}</button></form>
        <form action={setChatTest}><input name="id" type="hidden" value={chat.id} /><input name="test" type="hidden" value={chat.test ? "nao" : "sim"} /><button className={button} type="submit">{chat.test ? "Contar como cliente" : "Marcar como teste"}</button></form>
        {!human && chat.lastError && chat.messages.at(-1)?.from === "cliente" && windowOpen(chat) && sellerEnabled() && <form action={retryChat}><input name="id" type="hidden" value={chat.id} /><button className={button} type="submit">Tentar responder de novo</button></form>}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          <ol className="grid gap-3 rounded-lg border border-line bg-white p-4">
            {chat.messages.map((message) => (
              <li className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${message.from === "cliente" ? "bg-mist" : "justify-self-end bg-blue-50"}`} key={message.id}>
                <span className="block text-xs font-semibold text-neutral-700">{message.from === "cliente" ? "Cliente" : message.from === "ia" ? sellerName : "Equipe"}, {dateTime(message.at)}{chat.undelivered?.includes(message.id) ? " (não entregue)" : ""}</span>
                <span className="mt-1 block whitespace-pre-line break-words text-ink">{message.text}</span>
              </li>
            ))}
          </ol>
          {!whatsappConfig() ? null : windowOpen(chat) ? <ReplyForm id={chat.id} /> : <p className="mt-4 rounded-md bg-mist px-4 py-3 text-sm text-neutral-700">Passaram 24 horas desde a última mensagem do cliente. O WhatsApp só libera nova resposta quando ele escrever de novo.</p>}
        </div>
        <aside className="self-start rounded-lg border border-line bg-white p-4 text-sm">
          <dl className="grid gap-3">{facts.map(([label, value]) => <div key={label}><dt className="text-neutral-700">{label}</dt><dd className="break-words font-semibold text-ink">{value}</dd></div>)}</dl>
          <form action={removeChat} className="mt-5 border-t border-line pt-4"><input name="id" type="hidden" value={chat.id} /><label className="flex items-start gap-2"><input className="mt-1" name="confirm" required type="checkbox" value="sim" />Quero apagar esta conversa e os dados do cliente aqui</label><button className={`${button} mt-2`} type="submit">Apagar conversa</button></form>
        </aside>
      </div>
    </div>
  );
}
