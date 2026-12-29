import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight, Gamepad2 } from "lucide-react";
import { CartBar } from "@/components/store/CartBar";
import { CartLink } from "@/components/store/CartLink";
import { ProductCard } from "@/components/store/ProductCard";
import { CardsSkeleton } from "@/components/store/StoreSkeleton";
import { StateSelect } from "@/components/store/StateSelect";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { createMetadata } from "@/lib/seo";
import { getGamesCollection, getStoreMode } from "@/lib/store/catalog";
import { normalizeState, stateCookie } from "@/lib/store/cnpj.mjs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = createMetadata({
  title: "Games: controles, monitores gamer e acessórios",
  description: "Controles e acessórios para Xbox e Nintendo Switch, monitores gamer, headsets e mais, com preço e estoque do distribuidor.",
  path: "/loja/games",
});

export default async function GamesPage() {
  const shipToState = normalizeState((await cookies()).get(stateCookie)?.value);
  const mode = getStoreMode();
  return (
    <>
      <section className="relative overflow-hidden bg-navy text-white">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-fuchsia-500 opacity-25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 size-80 rounded-full bg-[var(--brand-aqua)] opacity-20 blur-3xl" />
        <div className="site-container relative py-10 md:py-14">
          <div className="text-white/70 [&_a]:text-white/80 [&_li]:text-white/70"><Breadcrumbs items={[{ label: "Loja", href: "/loja" }, { label: "Games" }]} /></div>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="site-kicker flex items-center gap-2 text-fuchsia-300"><Gamepad2 aria-hidden size={18} /> Games</p>
              <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">Controles, monitores gamer e acessórios</h1>
              <p className="mt-4 leading-7 text-white/80">Itens de jogos em estoque no distribuidor: acessórios para Xbox e Nintendo Switch, monitores de alta taxa de atualização, headsets e mais.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 [&_label]:text-white [&_select]:text-ink">
              <StateSelect value={shipToState} />
              <CartLink />
            </div>
          </div>
        </div>
      </section>
      <section className="bg-[#f7fafc] py-8 md:py-10">
        <div className="site-container">
          {mode === "off" ? (
            <p className="rounded-xl border border-line bg-white p-6">Catálogo em implantação. <Link className="font-semibold text-blue-700 underline" href="/contato">Peça uma cotação</Link>.</p>
          ) : (
            <Suspense fallback={<CardsSkeleton />} key={shipToState}>
              <Games shipToState={shipToState} />
            </Suspense>
          )}
          <p className="mt-8 pb-16 text-xs leading-5 text-neutral-600">Venda exclusiva para empresas com CNPJ, faturada e entregue direto pelo distribuidor. Preços em reais para entrega em {shipToState}, sujeitos a confirmação de estoque, frete e impostos. Imagens ilustrativas.</p>
        </div>
      </section>
      <CartBar />
    </>
  );
}

async function Games({ shipToState }: { shipToState: string }) {
  const collection = await getGamesCollection(shipToState);
  if (collection.error) return <p className="rounded-md bg-red-50 px-4 py-3 text-red-900" role="alert">{collection.error}</p>;
  if (!collection.groups.length) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-white p-8 text-center">
        <p className="font-semibold text-ink">Nenhum item de games com estoque agora.</p>
        <Link className="site-text-link mt-3" href="/contato">Peça uma cotação <ArrowRight aria-hidden size={16} /></Link>
      </div>
    );
  }
  return (
    <>
      <nav aria-label="Grupos" className="flex flex-wrap gap-2">
        {collection.groups.map((group) => <a className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-blue-700 hover:text-blue-700" href={`#${group.id}`} key={group.id}>{group.title} ({group.products.length})</a>)}
      </nav>
      {collection.groups.map((group) => (
        <section aria-labelledby={group.id} className="mt-8 scroll-mt-24" key={group.id}>
          <h2 className="text-xl font-semibold text-ink" id={group.id}>{group.title}</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {group.products.map((product) => <ProductCard key={product.sku} product={product} state={shipToState} />)}
          </ul>
        </section>
      ))}
    </>
  );
}
