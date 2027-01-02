import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowRight, MessageCircle, Plus } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { CartBar } from "@/components/store/CartBar";
import { CartLink } from "@/components/store/CartLink";
import { ProductCard } from "@/components/store/ProductCard";
import { CardsSkeleton } from "@/components/store/StoreSkeleton";
import { StateSelect } from "@/components/store/StateSelect";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { createWhatsappUrl } from "@/config/company";
import { priceBRL } from "@/lib/format";
import { breadcrumbSchema, createMetadata, faqSchema } from "@/lib/seo";
import { getCollection } from "@/lib/store/catalog";
import { normalizeState, stateCookie } from "@/lib/store/cnpj.mjs";
import { collectionPath, findCollection, storeCollections } from "@/lib/store/collections.mjs";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ colecao: string }> };

const faqs = [
  { question: "Precisa ter CNPJ para comprar?", answer: "Sim. A venda é só para empresas com CNPJ. A nota fiscal é emitida pelo distribuidor para o CNPJ da sua empresa." },
  { question: "Como funciona a compra?", answer: "Adicione os itens ao orçamento no site ou chame no WhatsApp. Confirmamos preço, estoque, frete e prazo por escrito, e o pedido só é feito depois da sua aprovação." },
  { question: "Entregam na minha cidade?", answer: "A entrega é feita pelo distribuidor em todo o Brasil. O frete e o prazo dependem da cidade e vão no orçamento." },
  { question: "Vocês também instalam?", answer: "Sim. A instalação e a configuração podem entrar na mesma proposta. Conte onde fica a empresa e o que precisa ser feito." },
];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = findCollection((await params).colecao);
  if (!collection) return {};
  return createMetadata({ title: collection.title, description: collection.description, path: collectionPath(collection) });
}

export default async function CollectionPage({ params }: Props) {
  const collection = findCollection((await params).colecao);
  if (!collection) notFound();
  const shipToState = normalizeState((await cookies()).get(stateCookie)?.value);
  const whatsapp = createWhatsappUrl(`Olá! Quero comprar ${collection.want} para a minha empresa. Quantidade: `);

  return (
    <>
      <section className="bg-navy text-white">
        <div className="site-container py-10 md:py-14">
          <Breadcrumbs items={[{ label: "Loja", href: "/loja" }, { label: collection.label }]} tone="light" />
          <h1 className="max-w-3xl text-3xl font-semibold leading-tight sm:text-4xl">{collection.title}</h1>
          <p className="mt-4 max-w-2xl leading-7 text-white/80">{collection.intro}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3 [&_label]:text-white [&_select]:text-ink">
            <a className="inline-flex min-h-12 items-center gap-2 rounded-md bg-emerald-700 px-5 font-semibold text-white transition hover:bg-emerald-800" data-analytics-event="store_collection_whatsapp" href={whatsapp} rel="noopener noreferrer" target="_blank"><MessageCircle aria-hidden size={17} /> Comprar pelo WhatsApp</a>
            <StateSelect value={shipToState} />
            <CartLink />
          </div>
        </div>
      </section>

      <section className="bg-[#f7fafc] py-8 md:py-10">
        <div className="site-container">
          <Suspense fallback={<CardsSkeleton />} key={shipToState}>
            <Products shipToState={shipToState} slug={collection.slug} />
          </Suspense>
          <p className="mt-8 text-xs leading-5 text-neutral-600">Venda exclusiva para empresas com CNPJ, faturada e entregue direto pelo distribuidor. Preços em reais para entrega em {shipToState}, sujeitos a confirmação de estoque, frete e impostos no fechamento do pedido. Imagens ilustrativas.</p>
        </div>
      </section>

      <section className="site-band">
        <div className="site-container">
          <h2 className="text-2xl font-semibold sm:text-3xl">Como escolher</h2>
          <ul className="mt-6 grid gap-8 md:grid-cols-3">
            {collection.tips.map((tip) => (
              <li className="border-t-2 border-blue-700 pt-4" key={tip.title}>
                <h3 className="font-semibold">{tip.title}</h3>
                <p className="mt-2 leading-7 text-neutral-700">{tip.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="site-band border-t border-line bg-mist">
        <div className="site-container grid gap-10 pb-16 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="text-2xl font-semibold">Perguntas frequentes</h2>
            <div className="mt-4 divide-y divide-line border-y border-line">
              {faqs.map(({ question, answer }) => (
                <details className="group" key={question}>
                  <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-3 font-semibold">
                    {question}<Plus aria-hidden className="shrink-0 text-blue-700 transition-transform group-open:rotate-45" size={18} />
                  </summary>
                  <p className="pb-4 text-sm leading-7 text-neutral-700">{answer}</p>
                </details>
              ))}
            </div>
          </div>
          <nav aria-label="Outros produtos">
            <h2 className="text-2xl font-semibold">Veja também</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {storeCollections.filter((other) => other !== collection).map((other) => (
                <li key={other.slug}><Link className="flex min-h-12 items-center justify-between gap-3 font-semibold hover:text-blue-700" href={collectionPath(other)} prefetch={false}>{other.label} <ArrowRight aria-hidden className="text-blue-700" size={16} /></Link></li>
              ))}
            </ul>
          </nav>
        </div>
      </section>
      <CartBar />
      <JsonLd data={[faqSchema(faqs), breadcrumbSchema([{ name: "Início", path: "/" }, { name: "Loja", path: "/loja" }, { name: collection.label, path: collectionPath(collection) }])]} />
    </>
  );
}

async function Products({ slug, shipToState }: { slug: string; shipToState: string }) {
  const { products, error } = await getCollection(slug, shipToState);
  if (error || !products.length) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-white p-8 text-center" role={error ? "alert" : undefined}>
        <p className="font-semibold text-ink">{error ?? "Nenhum item com estoque agora."}</p>
        <Link className="site-text-link mt-3" href="/contato">Peça uma cotação <ArrowRight aria-hidden size={16} /></Link>
      </div>
    );
  }
  const lowest = products[0].price;
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold text-ink">{lowest !== null ? `Em estoque a partir de ${priceBRL(lowest)}` : "Produtos da loja"}</h2>
        <Link className="text-sm font-semibold text-blue-700 underline" href="/loja">Ver a loja completa</Link>
      </div>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => <ProductCard key={product.sku} product={product} state={shipToState} />)}
      </ul>
    </>
  );
}
