import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Mail, MessageCircle } from "lucide-react";
import { company, createWhatsappUrl } from "@/config/company";
import { priceBRL } from "@/lib/format";
import { getProposal } from "@/lib/store/storage";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Proposta comercial", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }> };

export default async function ProposalPage({ params }: Props) {
  const id = (await params).id;
  const proposal = /^[a-f0-9]{32}$/.test(id) ? await getProposal(id) : undefined;
  if (!proposal) notFound();
  const total = proposal.lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const validUntil = proposal.validUntil ? new Date(`${proposal.validUntil}T12:00:00`).toLocaleDateString("pt-BR") : undefined;
  const expired = proposal.validUntil ? proposal.validUntil < new Date().toISOString().slice(0, 10) : false;
  const message = `Olá! Quero aprovar a proposta "${proposal.title}" da Creativity (${company.siteUrl}/loja/proposta/${proposal.id}), no total de ${priceBRL(total)}.`;

  return (
    <section className="site-band">
      <div className="site-container max-w-4xl">
        <p className="site-kicker">Proposta comercial</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink">{proposal.title}</h1>
        <p className="mt-2 text-neutral-700">{proposal.customerName ? `Para ${proposal.customerName}. ` : ""}{validUntil ? `Válida até ${validUntil}.` : ""}</p>
        {expired && <p className="mt-4 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">Esta proposta venceu. Fale com a Creativity para atualizar os valores.</p>}
        <div className="mt-6 overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-mist"><tr>{["Produto", "Qtd.", "Preço unitário", "Subtotal"].map((head) => <th className="px-4 py-3 font-semibold text-ink" key={head}>{head}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {proposal.lines.map((line) => (
                <tr key={line.sku}>
                  <td className="px-4 py-3"><span className="font-semibold text-ink">{line.name}</span><span className="block text-xs text-neutral-600">{line.brand ? `${line.brand} · ` : ""}Cód. {line.vendorPartNumber || line.sku}</span></td>
                  <td className="px-4 py-3">{line.quantity}</td>
                  <td className="px-4 py-3">{priceBRL(line.price)}</td>
                  <td className="px-4 py-3 font-semibold">{priceBRL(line.price * line.quantity)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-line text-base font-semibold text-ink"><tr><td className="px-4 py-3" colSpan={3}>Total</td><td className="px-4 py-3">{priceBRL(total)}</td></tr></tfoot>
          </table>
        </div>
        <p className="mt-3 text-xs leading-5 text-neutral-600">Venda para CNPJ, faturada e entregue pelo distribuidor. Valores sujeitos a confirmação de frete e impostos no fechamento.</p>
        {!expired && (
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="site-button" href={createWhatsappUrl(message)} rel="noopener noreferrer" target="_blank"><MessageCircle aria-hidden size={17} /> Aprovar pelo WhatsApp</a>
            <a className="site-button site-button-outline-dark" href={`mailto:${company.email}?subject=${encodeURIComponent(`Aprovação: ${proposal.title}`)}&body=${encodeURIComponent(message)}`}><Mail aria-hidden size={17} /> Aprovar por e-mail</a>
          </div>
        )}
      </div>
    </section>
  );
}
