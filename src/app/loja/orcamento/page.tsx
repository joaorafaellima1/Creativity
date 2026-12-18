import type { Metadata } from "next";
import { QuoteRequest } from "@/components/store/QuoteRequest";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...createMetadata({
    title: "Meu orçamento",
    description: "Revise os produtos escolhidos e envie o pedido de orçamento para a Creativity.",
    path: "/loja/orcamento",
  }),
  robots: { index: false, follow: true },
};

export default function QuotePage() {
  return (
    <section className="site-band bg-mist">
      <div className="site-container">
        <Breadcrumbs items={[{ label: "Loja", href: "/loja" }, { label: "Meu orçamento" }]} />
        <h1 className="site-title">Meu orçamento</h1>
        <p className="mt-4 max-w-2xl leading-7 text-neutral-700">Revise os itens e envie seus dados. A Creativity confirma preço, estoque, frete e prazo. Depois da aprovação, o distribuidor emite a nota fiscal e entrega direto para a sua empresa.</p>
        <div className="mt-8">
          <QuoteRequest />
        </div>
      </div>
    </section>
  );
}
