import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { after } from "next/server";
import { ArrowLeft, ArrowRight, BadgeCheck, Building2, Cloud, Gamepad2, Headset, Info, Search, Truck } from "lucide-react";
import { CommercialCta } from "@/components/marketing/CommercialCta";
import { CartBar } from "@/components/store/CartBar";
import { CartLink } from "@/components/store/CartLink";
import { CatalogFilters } from "@/components/store/CatalogFilters";
import { iconForCategory } from "@/components/store/CategoryIcon";
import { ProductCard } from "@/components/store/ProductCard";
import { CardsSkeleton } from "@/components/store/StoreSkeleton";
import { StateSelect } from "@/components/store/StateSelect";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { defaultStoreQuery, storeShortcuts } from "@/data/store";
import { createMetadata } from "@/lib/seo";
import { getCatalog, getStoreMode } from "@/lib/store/catalog";
import { getCloudConfig, listCloudProducts } from "@/lib/store/cloud";
import { getCatalogFacets, mergeFacet } from "@/lib/store/facets";
import { prettyBrand, prettyName } from "@/lib/store/text.mjs";
import { normalizeState, stateCookie } from "@/lib/store/cnpj.mjs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = createMetadata({
  title: "Loja de tecnologia para empresas",
  description: "Notebooks, monitores, redes, segurança e licenças com preço e estoque atualizados. Monte seu orçamento com a Creativity.",
  path: "/loja",
});

type Props = { searchParams: Promise<{ q?: string | string[]; pagina?: string | string[]; categoria?: string | string[]; fabricante?: string | string[] }> };

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

const promises = [
  { icon: Building2, title: "Direto do distribuidor", text: "Nota fiscal emitida pelo distribuidor para o CNPJ da sua empresa" },
  { icon: BadgeCheck, title: "Estoque em tempo real", text: "Preço e disponibilidade direto do distribuidor" },
  { icon: Truck, title: "Entrega em todo o Brasil", text: "Frete e prazo confirmados no orçamento" },
  { icon: Headset, title: "Suporte especializado", text: "Instalação e configuração com a nossa equipe" },
];

export default async function StorePage({ searchParams }: Props) {
  const params = await searchParams;
  const typed = first(params.q).trim().slice(0, 80);
  const query = typed || defaultStoreQuery;
  const page = Math.max(1, Math.min(200, Number.parseInt(first(params.pagina), 10) || 1));
  const shipToState = normalizeState((await cookies()).get(stateCookie)?.value);
  const category = first(params.categoria).trim().slice(0, 80) || undefined;
  const vendor = first(params.fabricante).trim().slice(0, 80) || undefined;
  const mode = getStoreMode();
  const cloud = getCloudConfig();
  // Deixa a lista de nuvem pronta em segundo plano: a primeira leitura completa leva dezenas de segundos.
  if (cloud) after(() => listCloudProducts(cloud).then(() => undefined, () => undefined));

  return (
    <>
      <section className="relative overflow-hidden bg-navy text-white">
        <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 size-96 rounded-full bg-[var(--brand-aqua)] opacity-20 blur-3xl" />
        <div className="site-container relative py-10 md:py-14">
          <div className="text-white/70 [&_a]:text-white/80 [&_li]:text-white/70"><Breadcrumbs items={[{ label: "Loja" }]} /></div>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="site-kicker text-[var(--brand-aqua)]">Loja Creativity</p>
              <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">Tecnologia para a sua empresa, com preço e estoque em tempo real</h1>
              <p className="mt-4 leading-7 text-white/80">Escolha os produtos e monte o orçamento. A Creativity confirma as condições, e o distribuidor fatura e entrega direto para a sua empresa.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 [&_label]:text-white [&_select]:text-ink">
              <StateSelect value={shipToState} />
              <CartLink />
            </div>
          </div>
          {mode !== "off" && (
            <form action="/loja" className="mt-8 flex overflow-hidden rounded-xl bg-white p-1.5 shadow-xl shadow-black/10" role="search">
              <label className="sr-only" htmlFor="store-search">Buscar produtos</label>
              <Search aria-hidden className="ml-3 shrink-0 self-center text-neutral-500" size={20} />
              <input
                className="min-h-12 w-full min-w-0 bg-transparent px-3 text-base text-ink outline-none placeholder:text-neutral-500"
                defaultValue={typed}
                id="store-search"
                maxLength={80}
                name="q"
                placeholder="Busque por produto, marca ou código"
                type="search"
              />
              <button className="site-button shrink-0 cursor-pointer" type="submit">Buscar</button>
            </form>
          )}
        </div>
      </section>

      <section className="border-b border-line bg-white">
        <ul className="site-container grid grid-cols-2 gap-x-6 gap-y-4 py-5 lg:grid-cols-4">
          {promises.map(({ icon: Icon, title, text }) => (
            <li className="flex items-start gap-3" key={title}>
              <Icon aria-hidden className="mt-0.5 shrink-0 text-blue-700" size={22} />
              <span className="text-sm leading-5"><strong className="block text-ink">{title}</strong><span className="hidden text-neutral-700 sm:inline">{text}</span></span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-[#f7fafc] py-8 md:py-10">
        <div className="site-container">
          {mode === "off" ? (
            <div className="rounded-xl border border-line bg-white p-6 sm:p-8">
              <h2 className="text-2xl font-semibold text-ink">Catálogo em implantação</h2>
              <p className="mt-3 max-w-2xl leading-7 text-neutral-700">Estamos conectando o catálogo online. Enquanto isso, a Creativity faz a cotação de qualquer produto para você.</p>
              <Link className="site-button mt-6" href="/contato">Pedir uma cotação <ArrowRight aria-hidden size={17} /></Link>
            </div>
          ) : (
            <>
              <nav aria-label="Categorias" className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
                <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
                  {storeShortcuts.map((shortcut) => {
                    const Icon = iconForCategory(shortcut.label);
                    const active = query === shortcut.query && !category && !vendor;
                    return (
                      <li key={shortcut.label}>
                        <Link
                          aria-current={active ? "page" : undefined}
                          className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${active ? "border-blue-700 bg-blue-700 text-white" : "border-line bg-white text-ink hover:border-blue-700 hover:text-blue-700"}`}
                          prefetch={false}
                          href={shortcut.query ? `/loja?q=${encodeURIComponent(shortcut.query)}` : "/loja"}
                        >
                          <Icon aria-hidden size={16} /> {shortcut.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <div className={`mt-5 grid gap-3 ${cloud ? "md:grid-cols-2" : ""}`}>
                <Link className="group relative flex items-center justify-between gap-4 overflow-hidden rounded-xl bg-navy px-5 py-4 text-white transition hover:ring-2 hover:ring-fuchsia-400" href="/loja/games">
                  <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-fuchsia-500 opacity-40 blur-2xl" />
                  <span className="relative flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-fuchsia-500 text-white"><Gamepad2 aria-hidden size={20} /></span>
                    <span><strong className="block">Games</strong><span className="text-sm text-white/80">Controles para Xbox e Switch, monitores gamer e headsets</span></span>
                  </span>
                  <ArrowRight aria-hidden className="relative shrink-0 transition group-hover:translate-x-0.5" size={20} />
                </Link>
                {cloud && (
                  <Link className="flex items-center justify-between gap-4 rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 to-white px-5 py-4 transition hover:border-blue-700" href="/loja/nuvem">
                    <span className="flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-700 text-white"><Cloud aria-hidden size={19} /></span>
                      <span><strong className="block text-ink">Assinaturas de nuvem</strong><span className="text-sm text-neutral-700">Microsoft 365, Azure e outras, com preço por licença</span></span>
                    </span>
                    <ArrowRight aria-hidden className="shrink-0 text-blue-700" size={20} />
                  </Link>
                )}
              </div>

              <Suspense fallback={<CardsSkeleton />} key={JSON.stringify([query, page, shipToState, category, vendor])}>
                <Catalog category={category} page={page} query={query} shipToState={shipToState} typed={typed} vendor={vendor} />
              </Suspense>

              <p className="mt-8 pb-16 text-xs leading-5 text-neutral-600">Venda exclusiva para empresas com CNPJ, faturada e entregue direto pelo distribuidor. Preços em reais para entrega em {shipToState}, sujeitos a confirmação de estoque, frete e impostos no fechamento do pedido. Imagens ilustrativas.</p>
            </>
          )}
        </div>
      </section>
      <CommercialCta title="Precisa de um projeto completo?" description="Além do equipamento, a Creativity cuida da instalação, da configuração e do suporte." />
      <CartBar />
    </>
  );
}

type CatalogProps = { query: string; typed: string; page: number; shipToState: string; category?: string; vendor?: string };

/** Parte que depende da Ingram. Fica separada para o topo da página aparecer na hora. */
async function Catalog({ query, typed, page, shipToState, category, vendor }: CatalogProps) {
  const [catalog, facets] = await Promise.all([getCatalog(query, page, shipToState, { category, vendor }), getCatalogFacets()]);
  const pageHref = (target: number) => `/loja?${new URLSearchParams({ ...(typed ? { q: typed } : {}), ...(category ? { categoria: category } : {}), ...(vendor ? { fabricante: vendor } : {}), pagina: String(target) })}`;
  const categoryOptions = mergeFacet(facets.categories, catalog.pageFacets.categories, category).map((value) => ({ value, label: prettyName(value) }));
  // Nomes diferentes na Ingram podem virar a mesma marca (ex.: "DELL" e "DELL INC"): mostra uma vez só.
  const vendorOptions = mergeFacet(facets.vendors, catalog.pageFacets.vendors, vendor)
    .map((value) => ({ value, label: prettyBrand(value) }))
    .filter((option, index, all) => option.value === vendor || all.findIndex((other) => other.label === option.label) === index);
  const heading = [query && `“${query}”`, category && prettyName(category), vendor && prettyBrand(vendor)].filter(Boolean).join(" · ");

  return (
    <>
      {catalog.mode === "live" && (categoryOptions.length > 0 || vendorOptions.length > 0) && (
        <CatalogFilters categories={categoryOptions} category={category} query={typed} vendor={vendor} vendors={vendorOptions} />
      )}

      {catalog.mode === "demo" && (
        <p className="mt-6 flex items-start gap-2 rounded-md bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
          <Info aria-hidden className="mt-0.5 shrink-0" size={17} /> Catálogo de demonstração com produtos e preços ilustrativos. Configure as credenciais da Ingram para exibir o catálogo real.
        </p>
      )}
      {catalog.error && <p className="mt-6 rounded-md bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">{catalog.error}</p>}

      {catalog.stale && (
        <p className="mt-6 flex items-start gap-2 rounded-md bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900" role="status">
          <Info aria-hidden className="mt-0.5 shrink-0" size={17} /> Preço e estoque não estão disponíveis agora. Estes são os últimos produtos consultados: monte o orçamento e a Creativity confirma os valores.
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold text-ink">{heading ? `Resultados para ${heading}` : catalog.stale ? "Últimos produtos consultados" : "Produtos em estoque"}</h2>
        <p className="text-sm text-neutral-700">Não achou o que precisa? <Link className="font-semibold text-blue-700 underline" href="/contato">Peça uma cotação</Link></p>
      </div>

      {!catalog.error && !catalog.products.length && (
        <div className="mt-6 rounded-xl border border-dashed border-line bg-white p-8 text-center">
          <p className="font-semibold text-ink">Nenhum produto com estoque{heading ? ` para ${heading}` : ""} nesta página.</p>
          <p className="mt-2 text-sm text-neutral-700">Tente outro termo, veja a próxima página ou peça uma cotação para a nossa equipe.</p>
        </div>
      )}

      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {catalog.products.map((product) => <ProductCard key={product.sku} product={product} state={shipToState} />)}
      </ul>

      {catalog.totalPages > 1 && (
        <nav aria-label="Paginação" className="mt-10 flex items-center justify-between gap-4 rounded-xl border border-line bg-white px-4 py-3">
          {page > 1 ? <Link className="site-text-link" href={pageHref(page - 1)} prefetch={false}><ArrowLeft aria-hidden size={16} /> Anterior</Link> : <span />}
          <span className="text-sm text-neutral-700">Página {page} de {catalog.totalPages}</span>
          {page < catalog.totalPages ? <Link className="site-text-link" href={pageHref(page + 1)} prefetch={false}>Próxima <ArrowRight aria-hidden size={16} /></Link> : <span />}
        </nav>
      )}
    </>
  );
}
