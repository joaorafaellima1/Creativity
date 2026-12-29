import Link from "next/link";
import { priceBRL } from "@/lib/format";
import { isAdmin } from "@/lib/store/admin";
import { listQuotes, quoteStatusLabel, quoteTotals } from "@/lib/store/storage";

export const dynamic = "force-dynamic";

const dateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

export default async function AdminQuotesPage() {
  if (!(await isAdmin())) return null;
  const quotes = await listQuotes();
  const open = quotes.filter((quote) => quote.status === "novo" || quote.status === "em_andamento");
  const closed = quotes.filter((quote) => quote.status === "fechado");
  const closedMargin = closed.reduce((sum, quote) => sum + (quoteTotals(quote).margin ?? 0), 0);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-ink">Orçamentos da loja</h1>
      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        {[["Em aberto", String(open.length)], ["Fechados", String(closed.length)], ["Comissão dos fechados (estimada)", priceBRL(closedMargin)]].map(([label, value]) => (
          <div className="rounded-lg border border-line bg-white p-4" key={label}><dt className="text-sm text-neutral-700">{label}</dt><dd className="mt-1 text-2xl font-semibold text-ink">{value}</dd></div>
        ))}
      </dl>
      {!quotes.length ? (
        <p className="mt-6 rounded-lg border border-dashed border-line bg-white p-6 text-neutral-700">Nenhum orçamento ainda. Os pedidos feitos na loja aparecem aqui com número, cliente, custo e margem.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-mist text-ink"><tr>{["Número", "Data", "Empresa", "UF", "Venda", "Custo", "Margem", "Status"].map((head) => <th className="px-3 py-2 font-semibold" key={head}>{head}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {quotes.map((quote) => {
                const totals = quoteTotals(quote);
                return (
                  <tr className="hover:bg-blue-50/40" key={quote.id}>
                    <td className="px-3 py-2 font-semibold"><Link className="text-blue-700 underline" href={`/loja/admin/orcamentos/${quote.id}`}>{quote.number}</Link></td>
                    <td className="px-3 py-2">{dateTime(quote.createdAt)}</td>
                    <td className="px-3 py-2">{quote.customer.company}<span className="block text-xs text-neutral-600">{quote.customer.cnpj}</span></td>
                    <td className="px-3 py-2">{quote.state}</td>
                    <td className="px-3 py-2">{priceBRL(totals.sale)}</td>
                    <td className="px-3 py-2">{totals.cost ? priceBRL(totals.cost) : "-"}</td>
                    <td className="px-3 py-2">{totals.margin !== null ? `${priceBRL(totals.margin)} (${Math.round((totals.margin / totals.cost) * 100)}%)` : "-"}</td>
                    <td className="px-3 py-2">{quoteStatusLabel[quote.status]}</td>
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
