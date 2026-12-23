import Link from "next/link";
import { ArrowLeft, Link2 } from "lucide-react";
import { company } from "@/config/company";
import { priceBRL } from "@/lib/format";
import { isAdmin } from "@/lib/store/admin";
import { saleFromCost } from "@/lib/store/catalog";
import { getIngramConfig, getIngramQuote, IngramError } from "@/lib/store/ingram";
import { prettyName } from "@/lib/store/text.mjs";
import { createProposal } from "../../actions";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ numero: string }>; searchParams: Promise<{ proposta?: string }> };

export default async function IngramQuotePage({ params, searchParams }: Props) {
  if (!(await isAdmin())) return null;
  const number = decodeURIComponent((await params).numero).slice(0, 40);
  const created = (await searchParams).proposta;
  const config = getIngramConfig();
  let quote: Awaited<ReturnType<typeof getIngramQuote>> | undefined;
  let error: string | undefined;
  try {
    if (!config) throw new Error("Credenciais da Ingram não configuradas.");
    quote = await getIngramQuote(config, number);
  } catch (cause) {
    error = cause instanceof IngramError ? `${cause.message}. ${cause.detail}`.slice(0, 300) : String((cause as Error).message ?? cause);
  }
  const lines = (quote?.products ?? []).map((product) => {
    const cost = typeof product.price?.quotePrice === "number" ? product.price.quotePrice : null;
    const price = cost !== null ? saleFromCost(cost, `${product.vpnCategory ?? ""} ${product.description ?? ""}`) : null;
    return { ...product, cost, price, quantity: Math.max(1, Number(product.quantity) || 1) };
  });
  const totalSale = lines.reduce((sum, line) => sum + (line.price ?? 0) * line.quantity, 0);
  const totalCost = lines.reduce((sum, line) => sum + (line.cost ?? 0) * line.quantity, 0);

  return (
    <div>
      <Link className="site-text-link" href="/loja/admin/cotacoes"><ArrowLeft aria-hidden size={16} /> Cotações</Link>
      <h1 className="mt-4 text-2xl font-semibold text-ink">Cotação {number}{quote?.quoteName ? ` · ${quote.quoteName}` : ""}</h1>
      {error && <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-900">{error}</p>}
      {created && (
        <p className="mt-4 flex flex-wrap items-center gap-2 rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <Link2 aria-hidden size={16} /> Proposta criada. Envie este link ao cliente:
          <Link className="break-all font-semibold underline" href={`/loja/proposta/${created}`} target="_blank">{company.siteUrl}/loja/proposta/{created}</Link>
        </p>
      )}
      {quote && (
        <>
          <p className="mt-2 text-sm text-neutral-700">
            {quote.specialBidId ? `Preço especial ${quote.specialBidId}. ` : ""}Validade: {(quote.ingramQuoteExpiryDate || quote.specialBidExpirationDate || "-").slice(0, 10)}{quote.endUserInfo?.companyName ? ` · Cliente final: ${quote.endUserInfo.companyName}` : ""}
          </p>
          <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-white">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-mist"><tr>{["Item", "Qtd.", "Custo cotado", "Preço de venda", "Margem"].map((head) => <th className="px-3 py-2 font-semibold text-ink" key={head}>{head}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {lines.map((line) => (
                  <tr key={`${line.lineNumber}-${line.ingramPartNumber}`}>
                    <td className="px-3 py-2">{prettyName(line.description || line.vendorPartNumber || line.ingramPartNumber)}<span className="block text-xs text-neutral-600">{line.vendorName} · {line.vendorPartNumber} · {line.ingramPartNumber}</span></td>
                    <td className="px-3 py-2">{line.quantity}</td>
                    <td className="px-3 py-2">{line.cost !== null ? priceBRL(line.cost) : "-"}</td>
                    <td className="px-3 py-2">{line.price !== null ? priceBRL(line.price) : "-"}</td>
                    <td className="px-3 py-2">{line.cost !== null && line.price !== null ? priceBRL((line.price - line.cost) * line.quantity) : "-"}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-line font-semibold"><tr><td className="px-3 py-2" colSpan={2}>Total</td><td className="px-3 py-2">{priceBRL(totalCost)}</td><td className="px-3 py-2">{priceBRL(totalSale)}</td><td className="px-3 py-2">{priceBRL(totalSale - totalCost)}</td></tr></tfoot>
            </table>
          </div>
          <form action={createProposal} className="mt-6 grid max-w-xl gap-3 rounded-lg border border-line bg-white p-4 text-sm">
            <h2 className="text-lg font-semibold text-ink">Gerar link de proposta para o cliente</h2>
            <p className="text-neutral-700">O cliente vê só os itens, quantidades e preços de venda. O custo não aparece.</p>
            <input name="quoteNumber" type="hidden" value={number} />
            <label className="font-semibold text-ink">Título<input className="mt-1 min-h-11 w-full rounded-md border border-neutral-400 px-3 font-normal" defaultValue={quote.quoteName} maxLength={120} name="title" /></label>
            <label className="font-semibold text-ink">Cliente<input className="mt-1 min-h-11 w-full rounded-md border border-neutral-400 px-3 font-normal" defaultValue={quote.endUserInfo?.companyName} maxLength={120} name="customerName" /></label>
            <button className="site-button cursor-pointer" type="submit">Gerar proposta</button>
          </form>
        </>
      )}
    </div>
  );
}
