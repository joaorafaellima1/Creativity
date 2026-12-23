import Link from "next/link";
import { priceBRL } from "@/lib/format";
import { isAdmin } from "@/lib/store/admin";
import { getIngramConfig, IngramError, searchIngramQuotes, type IngramQuoteSummary } from "@/lib/store/ingram";
import { listProposals } from "@/lib/store/storage";

export const dynamic = "force-dynamic";

const day = (value?: string) => (value ? new Date(value).toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "-");

export default async function IngramQuotesPage() {
  if (!(await isAdmin())) return null;
  const config = getIngramConfig();
  let quotes: IngramQuoteSummary[] = [];
  let error: string | undefined;
  if (config) {
    try {
      quotes = (await searchIngramQuotes(config)).quotes;
    } catch (cause) {
      error = cause instanceof IngramError ? `${cause.message}. ${cause.detail}`.slice(0, 300) : "Não foi possível consultar as cotações.";
    }
  } else error = "Credenciais da Ingram não configuradas.";
  const proposals = await listProposals();

  return (
    <div>
      <h1 className="text-2xl font-semibold text-ink">Cotações da Ingram</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-neutral-700">Cotações ativas criadas com a Ingram, inclusive preços especiais negociados com o fabricante. Abra uma cotação para ver o preço de venda com a margem da categoria e gerar um link de proposta para o cliente.</p>
      {error && <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-900">{error}</p>}
      {!error && !quotes.length && <p className="mt-4 rounded-lg border border-dashed border-line bg-white p-6 text-neutral-700">Nenhuma cotação ativa na Ingram nos últimos 30 dias.</p>}
      {quotes.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-mist"><tr>{["Cotação", "Nome", "Cliente final", "Preço especial", "Total (custo)", "Validade", "Status"].map((head) => <th className="px-3 py-2 font-semibold text-ink" key={head}>{head}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {quotes.map((quote) => (
                <tr key={quote.quoteNumber}>
                  <td className="px-3 py-2 font-semibold"><Link className="text-blue-700 underline" href={`/loja/admin/cotacoes/${encodeURIComponent(quote.quoteNumber ?? "")}`}>{quote.quoteNumber}</Link></td>
                  <td className="px-3 py-2">{quote.quoteName}</td>
                  <td className="px-3 py-2">{quote.endUserContact}</td>
                  <td className="px-3 py-2">{quote.specialBidNumber || "-"}</td>
                  <td className="px-3 py-2">{typeof quote.quoteTotal === "number" ? priceBRL(quote.quoteTotal) : "-"}</td>
                  <td className="px-3 py-2">{day(quote.ingramQuoteExpiryDate)}</td>
                  <td className="px-3 py-2">{quote.quoteStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-10 text-xl font-semibold text-ink">Propostas enviadas</h2>
      {!proposals.length ? <p className="mt-3 text-sm text-neutral-700">Nenhuma proposta gerada ainda.</p> : (
        <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-white text-sm">
          {proposals.map((proposal) => (
            <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3" key={proposal.id}>
              <span><strong className="text-ink">{proposal.title}</strong>{proposal.customerName ? ` · ${proposal.customerName}` : ""} · cotação {proposal.ingramQuoteNumber} · {day(proposal.createdAt)}</span>
              <Link className="font-semibold text-blue-700 underline" href={`/loja/proposta/${proposal.id}`} target="_blank">Abrir link do cliente</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
