import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, MessageCircle } from "lucide-react";
import { priceBRL } from "@/lib/format";
import { isAdmin } from "@/lib/store/admin";
import { getQuote, quoteStatusLabel, quoteTotals, type QuoteStatus } from "@/lib/store/storage";
import { Suspense } from "react";
import { saveQuote } from "../../actions";
import { CloudOrderPanel } from "./CloudOrderPanel";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function AdminQuotePage({ params }: Props) {
  if (!(await isAdmin())) return null;
  const quote = await getQuote((await params).id);
  if (!quote) notFound();
  const totals = quoteTotals(quote);
  const phone = quote.customer.phone?.replace(/\D/g, "");
  const whatsapp = phone ? `https://wa.me/${phone.startsWith("55") ? phone : `55${phone}`}?text=${encodeURIComponent(`Olá, ${quote.customer.name}! Sobre o orçamento ${quote.number} da Creativity:`)}` : undefined;

  return (
    <div>
      <Link className="site-text-link" href="/loja/admin/orcamentos"><ArrowLeft aria-hidden size={16} /> Orçamentos</Link>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl font-semibold text-ink">Orçamento {quote.number}</h1>
        <p className="text-sm text-neutral-700">{new Date(quote.createdAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} · via {quote.channel} · entrega em {quote.state}</p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="self-start overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-mist"><tr>{["Item", "Qtd.", "Preço visto", "Preço atual", "Custo Ingram", "Margem"].map((head) => <th className="px-3 py-2 font-semibold text-ink" key={head}>{head}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {quote.lines.map((line) => (
                <tr key={line.sku}>
                  <td className="px-3 py-2"><Link className="font-semibold text-blue-700 underline" href={line.sku.startsWith("nuvem-") ? "/loja/nuvem" : `/loja/produto/${encodeURIComponent(line.sku)}`}>{line.name}</Link><span className="block text-xs text-neutral-600">{line.sku}{line.inStock === false ? " · sem estoque no pedido" : ""}</span></td>
                  <td className="px-3 py-2">{line.quantity}</td>
                  <td className="px-3 py-2">{line.shownPrice !== null ? priceBRL(line.shownPrice) : "-"}</td>
                  <td className="px-3 py-2">{line.price !== null ? priceBRL(line.price) : "-"}</td>
                  <td className="px-3 py-2">{line.cost !== null ? priceBRL(line.cost) : "-"}</td>
                  <td className="px-3 py-2">{line.cost !== null && line.price !== null ? priceBRL((line.price - line.cost) * line.quantity) : "-"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-line font-semibold text-ink">
              <tr><td className="px-3 py-2" colSpan={3}>Total</td><td className="px-3 py-2">{priceBRL(totals.sale)}</td><td className="px-3 py-2">{totals.cost ? priceBRL(totals.cost) : "-"}</td><td className="px-3 py-2">{totals.margin !== null ? priceBRL(totals.margin) : "-"}</td></tr>
            </tfoot>
          </table>
          <p className="px-3 py-2 text-xs text-neutral-600">Preço e custo recalculados pela Ingram no momento do pedido. Custo sem impostos, conforme a Ingram devolve.</p>
        </div>

        <div className="grid content-start gap-4">
          <div className="rounded-lg border border-line bg-white p-4 text-sm leading-6">
            <h2 className="font-semibold text-ink">Cliente</h2>
            <p>{quote.customer.company}<br />CNPJ {quote.customer.cnpj}<br />{quote.customer.name}<br />{quote.customer.email}{quote.customer.phone ? <><br />{quote.customer.phone}</> : null}{quote.customer.city ? <><br />{quote.customer.city}</> : null}</p>
            {quote.customer.notes && <p className="mt-2 whitespace-pre-line text-neutral-700">“{quote.customer.notes}”</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <a className="site-button" href={`mailto:${quote.customer.email}?subject=${encodeURIComponent(`Orçamento ${quote.number} - Creativity`)}`}><Mail aria-hidden size={16} /> E-mail</a>
              {whatsapp && <a className="site-button site-button-outline-dark" href={whatsapp} rel="noopener noreferrer" target="_blank"><MessageCircle aria-hidden size={16} /> WhatsApp</a>}
            </div>
          </div>
          {quote.endUser && (
            <div className="rounded-lg border border-line bg-white p-4 text-sm leading-6">
              <h2 className="font-semibold text-ink">Usuário final</h2>
              <p>{quote.endUser.company}{quote.endUser.cnpj ? <><br />CNPJ {quote.endUser.cnpj}</> : null}{quote.endUser.contact ? <><br />{quote.endUser.contact}</> : null}{quote.endUser.email ? <><br />{quote.endUser.email}</> : null}</p>
            </div>
          )}
          <form action={saveQuote} className="rounded-lg border border-line bg-white p-4 text-sm">
            <input name="id" type="hidden" value={quote.id} />
            <label className="block font-semibold text-ink">Status
              <select className="mt-2 min-h-11 w-full rounded-md border border-neutral-400 px-3" defaultValue={quote.status} name="status">
                {(Object.keys(quoteStatusLabel) as QuoteStatus[]).map((status) => <option key={status} value={status}>{quoteStatusLabel[status]}</option>)}
              </select>
            </label>
            <label className="mt-3 block font-semibold text-ink">Anotação interna
              <textarea className="mt-2 min-h-24 w-full rounded-md border border-neutral-400 p-3 font-normal" defaultValue={quote.internalNote} maxLength={2000} name="internalNote" />
            </label>
            <button className="site-button mt-3 w-full cursor-pointer" type="submit">Salvar</button>
          </form>
        </div>
      </div>
      {quote.lines.some((line) => line.sku.startsWith("nuvem-")) && (
        <Suspense fallback={<p className="mt-6 text-sm text-neutral-700">Montando o pedido de nuvem…</p>}>
          <CloudOrderPanel quote={quote} />
        </Suspense>
      )}
    </div>
  );
}
