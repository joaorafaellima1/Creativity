import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Cloud, Search } from "lucide-react";
import { AddToQuoteButton } from "@/components/store/AddToQuoteButton";
import { CartBar } from "@/components/store/CartBar";
import { CartLink } from "@/components/store/CartLink";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { priceBRL } from "@/lib/format";
import { createMetadata } from "@/lib/seo";
import { getCloudCatalog, serviceLabel } from "@/lib/store/cloud-catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = createMetadata({
  title: "Assinaturas de nuvem para empresas",
  description: "Microsoft 365, Azure, backup, armazenamento e assinatura eletrônica com preço por licença, para empresas com CNPJ.",
  path: "/loja/nuvem",
});

type Props = { searchParams: Promise<{ q?: string | string[]; servico?: string | string[]; pagina?: string | string[] }> };

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function CloudStorePage({ searchParams }: Props) {
  const params = await searchParams;
  const query = first(params.q).trim().slice(0, 80);
  const service = first(params.servico).trim().slice(0, 80);
  const page = Math.max(1, Math.min(500, Number.parseInt(first(params.pagina), 10) || 1));
  const catalog = await getCloudCatalog(query, service, page);
  const href = (changes: Record<string, string>) => {
    const next = new URLSearchParams({ ...(query ? { q: query } : {}), ...(service ? { servico: service } : {}), ...changes });
    for (const [key, value] of [...next]) if (!value) next.delete(key);
    return `/loja/nuvem${next.size ? `?${next}` : ""}`;
  };

  return (
    <>
      <section className="relative overflow-hidden bg-navy text-white">
        <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 size-96 rounded-full bg-[var(--brand-aqua)] opacity-20 blur-3xl" />
        <div className="site-container relative py-10 md:py-14">
          <div className="text-white/70 [&_a]:text-white/80 [&_li]:text-white/70"><Breadcrumbs items={[{ label: "Loja", href: "/loja" }, { label: "Nuvem" }]} /></div>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="site-kicker text-[var(--brand-aqua)]">Assinaturas de nuvem</p>
              <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">Microsoft 365, Azure e mais, com preço por licença</h1>
              <p className="mt-4 leading-7 text-white/80">Escolha as assinaturas e a quantidade de licenças. A Creativity configura o tenant, migra os dados e dá suporte no dia a dia.</p>
            </div>
            <CartLink />
          </div>
          {catalog.configured && (
            <form action="/loja/nuvem" className="mt-8 flex overflow-hidden rounded-xl bg-white p-1.5 shadow-xl shadow-black/10" role="search">
              <label className="sr-only" htmlFor="cloud-search">Buscar assinaturas</label>
              <Search aria-hidden className="ml-3 shrink-0 self-center text-neutral-500" size={20} />
              <input className="min-h-12 w-full min-w-0 bg-transparent px-3 text-base text-ink outline-none placeholder:text-neutral-500" defaultValue={query} id="cloud-search" maxLength={80} name="q" placeholder="Ex.: Azure, Acronis, Dropbox" type="search" />
              {service && <input name="servico" type="hidden" value={service} />}
              <button className="site-button shrink-0 cursor-pointer" type="submit">Buscar</button>
            </form>
          )}
        </div>
      </section>

      <section className="bg-[#f7fafc] py-8 md:py-10">
        <div className="site-container">
          {!catalog.configured ? (
            <div className="rounded-xl border border-line bg-white p-6 sm:p-8">
              <h2 className="text-2xl font-semibold text-ink">Catálogo de nuvem em implantação</h2>
              <p className="mt-3 max-w-2xl leading-7 text-neutral-700">Enquanto conectamos o catálogo, a Creativity cota Microsoft 365, Azure e outras assinaturas para você.</p>
              <Link className="site-button mt-6" href="/contato">Pedir uma cotação <ArrowRight aria-hidden size={17} /></Link>
            </div>
          ) : (
            <>
              {catalog.services.length > 1 && (
                <nav aria-label="Serviços" className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
                  <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
                    {["", ...catalog.services].map((name) => {
                      const active = service === name;
                      return (
                        <li key={name || "todos"}>
                          <Link aria-current={active ? "page" : undefined} className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${active ? "border-blue-700 bg-blue-700 text-white" : "border-line bg-white text-ink hover:border-blue-700 hover:text-blue-700"}`} href={href({ servico: name, pagina: "" })} prefetch={false}>
                            <Cloud aria-hidden size={16} /> {name ? serviceLabel(name) : "Todos"}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              )}

              {catalog.error && <p className="mt-6 rounded-md bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">{catalog.error}</p>}

              <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-semibold text-ink">{query ? `Resultados para “${query}”` : service ? serviceLabel(service) : "Todas as assinaturas"}</h2>
                <p className="text-sm text-neutral-700">{catalog.total} {catalog.total === 1 ? "assinatura" : "assinaturas"}</p>
              </div>

              {!catalog.error && !catalog.products.length && (
                <div className="mt-6 rounded-xl border border-dashed border-line bg-white p-8 text-center">
                  <p className="font-semibold text-ink">Nenhuma assinatura encontrada.</p>
                  <p className="mt-2 text-sm text-neutral-700">Tente outro termo ou <Link className="font-semibold text-blue-700 underline" href="/contato">peça uma cotação</Link>.</p>
                </div>
              )}

              {catalog.usd && (
                <p className="mt-2 text-xs text-neutral-600">
                  Preços convertidos do dólar pela cotação PTAX de venda do Banco Central{catalog.usd.date ? ` de ${new Date(`${catalog.usd.date}T12:00:00`).toLocaleDateString("pt-BR")}` : ""} (US$ 1 = R$ {catalog.usd.rate.toLocaleString("pt-BR", { minimumFractionDigits: 4 })}). O valor final segue o câmbio do faturamento.
                </p>
              )}

              <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {catalog.products.map((product) => (
                  <li className="flex flex-col rounded-xl border border-line bg-white p-5 transition hover:border-blue-300 hover:shadow-lg hover:shadow-blue-900/5" key={product.sku}>
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-700"><Cloud aria-hidden size={15} /> {serviceLabel(product.service)}</p>
                    <h3 className="mt-2 line-clamp-3 font-semibold leading-6 text-ink">{product.name}</h3>
                    <p className="mt-1 text-xs text-neutral-600">Cód. {product.mpn}{product.minimumQuantity && product.minimumQuantity > 1 ? ` · mínimo ${product.minimumQuantity} licenças` : ""}</p>
                    <div className="mt-auto pt-4">
                      <p className="text-2xl font-semibold tracking-tight text-ink">{product.price !== null ? priceBRL(product.price) : "Sob consulta"}</p>
                      {product.price !== null && <p className="text-xs text-neutral-600">por licença, {product.period}{product.term ? ` · ${product.term}` : ""}</p>}
                      <AddToQuoteButton product={{ sku: product.sku, name: `${product.name} (${product.period}${product.term ? `, ${product.term}` : ""})`, brand: serviceLabel(product.service), price: product.price }} initialQuantity={product.minimumQuantity} />
                    </div>
                  </li>
                ))}
              </ul>

              {catalog.totalPages > 1 && (
                <nav aria-label="Paginação" className="mt-10 flex items-center justify-between gap-4 rounded-xl border border-line bg-white px-4 py-3">
                  {page > 1 ? <Link className="site-text-link" href={href({ pagina: String(page - 1) })} prefetch={false}><ArrowLeft aria-hidden size={16} /> Anterior</Link> : <span />}
                  <span className="text-sm text-neutral-700">Página {page} de {catalog.totalPages}</span>
                  {page < catalog.totalPages ? <Link className="site-text-link" href={href({ pagina: String(page + 1) })} prefetch={false}>Próxima <ArrowRight aria-hidden size={16} /></Link> : <span />}
                </nav>
              )}

              <p className="mt-8 pb-16 text-xs leading-5 text-neutral-600">Venda exclusiva para empresas com CNPJ, faturada direto pelo distribuidor. Valores por licença, sujeitos a confirmação no orçamento.</p>
            </>
          )}
        </div>
      </section>
      <CartBar />
    </>
  );
}
