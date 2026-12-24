import { isAdmin } from "@/lib/store/admin";
import { contactStatusLabel, listContacts, type ContactStatus } from "@/lib/store/storage";
import { saveContactStatus } from "../actions";

export const dynamic = "force-dynamic";

const dateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
const statuses = Object.keys(contactStatusLabel) as ContactStatus[];
const totalLabel: Record<ContactStatus, string> = { novo: "Novos", respondido: "Respondidos", arquivado: "Arquivados" };
const actionLabel: Record<ContactStatus, string> = { novo: "Voltar para novo", respondido: "Marcar respondido", arquivado: "Arquivar" };

export default async function AdminContactsPage() {
  // O layout não protege pedidos diretos ao conteúdo da página; a conferência precisa estar aqui também.
  if (!(await isAdmin())) return null;
  const contacts = await listContacts();

  return (
    <div>
      <h1 className="text-2xl font-semibold text-ink">Contatos do site</h1>
      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        {statuses.map((status) => (
          <div className="rounded-lg border border-line bg-white p-4" key={status}><dt className="text-sm text-neutral-700">{totalLabel[status]}</dt><dd className="mt-1 text-2xl font-semibold text-ink">{contacts.filter((contact) => contact.status === status).length}</dd></div>
        ))}
      </dl>
      {!contacts.length ? (
        <p className="mt-6 rounded-lg border border-dashed border-line bg-white p-6 text-neutral-700">Nenhum contato ainda. As mensagens enviadas pelo formulário do site aparecem aqui.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-mist text-ink"><tr>{["Data", "Contato", "Empresa", "Mensagem", "Situação"].map((head) => <th className="px-3 py-2 font-semibold" key={head}>{head}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {contacts.map((contact) => {
                const phone = contact.phone?.replace(/\D/g, "");
                return (
                  <tr className="align-top hover:bg-blue-50/40" key={contact.id}>
                    <td className="whitespace-nowrap px-3 py-2">{dateTime(contact.createdAt)}</td>
                    <td className="px-3 py-2">
                      <span className="font-semibold text-ink">{contact.name}</span>
                      <a className="block break-all text-blue-700 underline" href={`mailto:${contact.email}?subject=${encodeURIComponent("Seu contato com a Creativity")}`}>{contact.email}</a>
                      {contact.phone && (phone ? <a className="block text-blue-700 underline" href={`https://wa.me/${phone.length > 11 ? phone : `55${phone}`}`} rel="noopener noreferrer" target="_blank">{contact.phone}</a> : <span className="block">{contact.phone}</span>)}
                    </td>
                    <td className="px-3 py-2">{contact.company}</td>
                    <td className="max-w-md px-3 py-2">{contact.interest && <span className="block font-semibold text-ink">{contact.interest}</span>}<span className="whitespace-pre-line break-words">{contact.challenge}</span></td>
                    <td className="px-3 py-2">
                      <span className={contact.status === "novo" ? "font-semibold text-blue-700" : ""}>{contactStatusLabel[contact.status]}</span>
                      <form action={saveContactStatus} className="mt-1 flex flex-wrap gap-2">
                        <input name="id" type="hidden" value={contact.id} />
                        {statuses.filter((status) => status !== contact.status).map((status) => (
                          <button aria-label={`${actionLabel[status]}: ${contact.name}, ${contact.company}`} className="cursor-pointer rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink hover:border-blue-700 hover:text-blue-700" key={status} name="status" type="submit" value={status}>{actionLabel[status]}</button>
                        ))}
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
