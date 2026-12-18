import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowLeft, ArrowRight, HardDrive, Info, KeyRound, Laptop, Monitor, Network, Package, Printer, Search, ShieldCheck, Smartphone, Zap } from "lucide-react";
import { CommercialCta } from "@/components/marketing/CommercialCta";
import { AddToQuoteButton } from "@/components/store/AddToQuoteButton";
import { CartLink } from "@/components/store/CartLink";
import { StateSelect } from "@/components/store/StateSelect";
import { PageIntro } from "@/components/ui/PageIntro";
import { defaultStoreQuery, storeShortcuts } from "@/data/store";
import { priceBRL } from "@/lib/format";
import { createMetadata } from "@/lib/seo";
import { getCatalog } from "@/lib/store/catalog";
import { normalizeState, stateCookie } from "@/lib/store/cnpj.mjs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = createMetadata({
  title: "Loja de tecnologia para empresas",
  description: "Notebooks, monitores, redes, segurança e licenças com preço e estoque atualizados. Monte seu orçamento com a Creativity.",
  path: "/loja",
});

type Props = { searchParams: Promise<{ q?: string | string[]; pagina?: string | string[] }> };

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function StorePage({ searchParams }: Props) {
  const params = await searchParams;
  const typed = first(params.q).trim().slice(0, 80);
  const query = typed || defaultStoreQuery;
  const page = Math.max(1, Math.min(200, Number.parseInt(first(params.pagina), 10) || 1));
  const shipToState = normalizeState((await cookies()).get(stateCookie)?.value);
  const catalog = await getCatalog(query, page, shipToState);
  const pageHref = (target: number) => `/loja?${new URLSearchParams({ ...(typed ? { q: typed } : {}), pagina: String(target) })}`;

  return (
    <>
      <PageIntro
        items={[{ label: "Loja" }]}
        title="Tecnologia para a sua empresa"
        description="Equipamentos, redes, segurança e licenças de grandes fabricantes, com preço e disponibilidade atualizados. Monte o orçamento e a Creativity confirma condições, frete e faturamento."
      >
        <CartLink />
      </PageIntro>

      <section className="site-band">
        <div className="site-container">
          {catalog.mode === "off" ? (
            <div className="rounded-lg border border-line bg-mist p-6 sm:p-8">
              <h2 className="text-2xl font-semibold text-ink">Catálogo em implantação</h2>
              <p className="mt-3 max-w-2xl leading-7 text-neutral-700">Estamos conectando o catálogo online. Enquanto isso, a Creativity faz a cotação de qualquer produto para você.</p>
              <Link className="site-button mt-6" href="/contato">Pedir uma cotação <ArrowRight aria-hidden size={17} /></Link>
            </div>
          ) : (
            <>
              <div className="mb-4 flex justify-end"><StateSelect value={shipToState} /></div>
              <form action="/loja" className="flex flex-col gap-3 sm:flex-row" role="search">
                <label className="sr-only" htmlFor="store-search">Buscar produtos</label>
                <input
                  className="min-h-12 w-full rounded-md border border-neutral-400 bg-white px-3 py-3 text-base text-ink focus:border-blue-700"
                  defaultValue={typed}
                  id="store-search"
                  maxLength={80}
                  name="q"
                  placeholder="Busque por produto, marca ou código"
                  type="search"
                />
                <button className="site-button cursor-pointer" type="submit">Buscar <Search aria-hidden size={17} /></button>
              </form>
              <nav aria-label="Categorias" className="mt-4 flex flex-wrap gap-2">
                {storeShortcuts.map((shortcut) => (
                  <Link
                    aria-current={query === shortcut.query ? "page" : undefined}
                    className="rounded-full border border-line px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-blue-700 aria-[current=page]:border-blue-700 aria-[current=page]:bg-blue-50"
                    href={shortcut.query ? `/loja?q=${encodeURIComponent(shortcut.query)}` : "/loja"}
                    key={shortcut.query}
                  >
                    {shortcut.label}
                  </Link>
                ))}
              </nav>

              {catalog.mode === "demo" && (
                <p className="mt-6 flex items-start gap-2 rounded-md bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
                  <Info aria-hidden className="mt-0.5 shrink-0" size={17} /> Catálogo de demonstração com produtos e preços ilustrativos. Configure as credenciais da Ingram para exibir o catálogo real.
                </p>
              )}
              {catalog.error && <p className="mt-6 rounded-md bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">{catalog.error}</p>}

              {!catalog.error && !catalog.products.length && (
                <p className="mt-8 text-neutral-700">Nenhum produto com estoque encontrado{query ? ` para “${query}”` : ""}. Tente outro termo ou <Link className="font-semibold text-blue-700 underline" href="/contato">peça uma cotação</Link>.</p>
              )}

              {catalog.products.length > 0 && (
                <p className="mt-8 text-sm text-neutral-700">
                  Produtos com estoque disponível{query ? ` para “${query}”` : ""}. Não achou o que precisa? <Link className="font-semibold text-blue-700 underline" href="/contato">Peça uma cotação</Link>.
                </p>
              )}

              <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {catalog.products.map((product) => (
                  <li className="flex flex-col rounded-lg border border-line bg-white p-5" key={product.sku}>
                    <Link aria-hidden className="mb-4 grid aspect-[4/3] place-items-center overflow-hidden rounded-md bg-mist" href={`/loja/produto/${encodeURIComponent(product.sku)}`} tabIndex={-1}>
                      {product.image ? (
                        // eslint-disable-next-line @next/next/no-img-element -- imagem externa do Icecat
                        <img alt="" className="size-full object-contain p-2" decoding="async" loading="lazy" src={product.image} />
                      ) : (
                        <CategoryIcon category={`${product.category ?? ""} ${product.name}`} />
                      )}
                    </Link>
                    <p className="text-xs font-semibold uppercase text-blue-700">{product.brand || "Fabricante"}{product.category ? ` · ${product.category}` : ""}</p>
                    <h2 className="mt-2 line-clamp-3 font-semibold leading-6 text-ink"><Link className="hover:text-blue-700 hover:underline" href={`/loja/produto/${encodeURIComponent(product.sku)}`}>{product.name}</Link></h2>
                    <p className="mt-2 text-xs text-neutral-600">Cód. {product.vendorPartNumber || product.sku}</p>
                    <div className="mt-auto pt-4">
                      <p className="text-xl font-semibold text-ink">{product.price !== null ? priceBRL(product.price) : "Sob consulta"}</p>
                      <p className={`mt-1 text-sm ${product.stock.status === "disponivel" ? "text-emerald-700" : "text-neutral-700"}`}>{product.stock.label}</p>
                      <AddToQuoteButton product={{ sku: product.sku, name: product.name, brand: product.brand, price: product.price, state: shipToState }} />
                    </div>
                  </li>
                ))}
              </ul>

              {catalog.totalPages > 1 && (
                <nav aria-label="Paginação" className="mt-10 flex items-center justify-between gap-4">
                  {page > 1 ? <Link className="site-text-link" href={pageHref(page - 1)}><ArrowLeft aria-hidden size={16} /> Anterior</Link> : <span />}
                  <span className="text-sm text-neutral-700">Página {page} de {catalog.totalPages}</span>
                  {page < catalog.totalPages ? <Link className="site-text-link" href={pageHref(page + 1)}>Próxima <ArrowRight aria-hidden size={16} /></Link> : <span />}
                </nav>
              )}

              <p className="mt-10 text-sm leading-6 text-neutral-700">Venda exclusiva para empresas com CNPJ. Preços em reais para entrega em {shipToState}, sujeitos a confirmação de estoque, frete e impostos no fechamento do pedido.</p>
            </>
          )}
        </div>
      </section>
      <CommercialCta title="Precisa de um projeto completo?" description="Além do equipamento, a Creativity cuida da instalação, da configuração e do suporte." />
    </>
  );
}

const categoryIcons: [RegExp, typeof Laptop][] = [
  [/notebook|laptop|note /i, Laptop],
  [/tablet|smartphone|celular/i, Smartphone],
  [/monitor|display|tv/i, Monitor],
  [/impressora|printer|toner|cartucho/i, Printer],
  [/switch|roteador|router|rede|wireless|access point/i, Network],
  [/firewall|seguran|antiv/i, ShieldCheck],
  [/nobreak|ups|energia|estabilizador/i, Zap],
  [/ssd|hd |disco|storage|armazen|mem[oó]ria/i, HardDrive],
  [/licen|software|microsoft|assinatura/i, KeyRound],
];

function CategoryIcon({ category }: { category: string }) {
  const Icon = categoryIcons.find(([pattern]) => pattern.test(category))?.[1] ?? Package;
  return <Icon aria-hidden className="text-blue-700/60" size={56} strokeWidth={1.4} />;
}
