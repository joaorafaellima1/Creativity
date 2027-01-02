import { ProductGallery as ProductGalleryView } from "@/components/store/ProductGallery";
import { cache, Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { ArrowLeft, ArrowRight, CalendarClock, Info, MessageCircle, Replace, Warehouse } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { AddToQuoteButton } from "@/components/store/AddToQuoteButton";
import { CartBar } from "@/components/store/CartBar";
import { CartLink } from "@/components/store/CartLink";
import { StateSelect } from "@/components/store/StateSelect";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { createWhatsappUrl } from "@/config/company";
import { absoluteUrl, priceBRL } from "@/lib/format";
import { createMetadata } from "@/lib/seo";
import { getProduct, type ProductDetail } from "@/lib/store/catalog";
import { normalizeState, stateCookie } from "@/lib/store/cnpj.mjs";
import { buyMessage, collectionOf, collectionPath, productSchema } from "@/lib/store/collections.mjs";
import { productTitle } from "@/lib/store/text.mjs";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ sku: string }> };

/** O título e a página usam a mesma consulta, feita uma vez por visita. */
const loadProduct = cache(async (rawSku: string) => {
  const shipToState = normalizeState((await cookies()).get(stateCookie)?.value);
  return getProduct(decodeURIComponent(rawSku).slice(0, 40), shipToState);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sku } = await params;
  const product = await loadProduct(sku).catch(() => null);
  const title = product ? productTitle(product.name, product.brand) : `Produto ${decodeURIComponent(sku)}`;
  return createMetadata({
    title,
    description: product
      ? `${title}: consulte preço, estoque e especificações. Venda para empresas com CNPJ, com nota fiscal do distribuidor.`
      : "Preço, estoque e especificações do produto na loja da Creativity.",
    path: `/loja/produto/${sku}`,
  });
}

export default async function ProductPage({ params }: Props) {
  const { sku } = await params;
  const shipToState = normalizeState((await cookies()).get(stateCookie)?.value);
  let product: Awaited<ReturnType<typeof getProduct>>;
  try {
    product = await loadProduct(sku);
  } catch {
    return (
      <section className="site-band">
        <div className="site-container">
          <p className="rounded-md bg-red-50 px-4 py-3 text-red-900" role="alert">Não foi possível consultar este produto agora. Tente novamente em alguns minutos.</p>
          <Link className="site-text-link mt-6" href="/loja"><ArrowLeft aria-hidden size={16} /> Voltar para a loja</Link>
        </div>
      </section>
    );
  }
  if (!product) notFound();

  const collection = collectionOf(product);
  const url = absoluteUrl(`/loja/produto/${encodeURIComponent(product.sku)}`);
  const formatDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR");

  return (
    <section className="site-band">
      <div className="site-container">
        <Breadcrumbs items={[{ label: "Loja", href: "/loja" }, ...(collection ? [{ label: collection.label, href: collectionPath(collection) }] : []), { label: product.vendorPartNumber || product.sku }]} />
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr]">
          <div>
            <Suspense fallback={<Gallery images={product.image ? [product.image] : []} name={product.name} />}>
              <ProductGallery product={product} />
            </Suspense>
          </div>

          <div>
            <p className="text-sm font-semibold uppercase text-blue-700">{product.brand}{product.category ? ` · ${product.category}` : ""}</p>
            <h1 className="mt-2 text-2xl font-semibold leading-tight text-ink sm:text-3xl">{product.name}</h1>
            {product.description && product.description !== product.name && <p className="mt-3 leading-7 text-neutral-700">{product.description}</p>}

            <div className="mt-6 rounded-lg border border-line bg-white p-5">
              {product.discontinued ? (
                <div>
                  <p className="text-xl font-semibold text-ink">Produto indisponível para venda</p>
                  <p className="mt-2 text-sm leading-6 text-neutral-700">O fabricante tirou este item de linha ou ele não está liberado para venda no momento.</p>
                  {product.replacementSku && (
                    <Link className="site-button mt-4" href={`/loja/produto/${encodeURIComponent(product.replacementSku)}`}>
                      <Replace aria-hidden size={17} /> Ver o substituto indicado
                    </Link>
                  )}
                  <Link className="site-text-link mt-4" href="/contato">Pedir uma alternativa à Creativity <ArrowRight aria-hidden size={16} /></Link>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      {product.listPrice && <p className="text-sm text-neutral-600">Preço sugerido pelo fabricante: <s>{priceBRL(product.listPrice)}</s></p>}
                      <p className="text-3xl font-semibold text-ink">{product.price !== null ? priceBRL(product.price) : "Sob consulta"}</p>
                    </div>
                    <StateSelect value={shipToState} />
                  </div>
                  <p className={`mt-2 text-sm ${product.stock.status === "disponivel" ? "text-emerald-700" : "text-neutral-700"}`}>
                    {product.stock.label}{product.quantity ? ` · ${product.quantity} unidades disponíveis no distribuidor` : ""}
                  </p>
                  {product.stock.status !== "disponivel" && (product.eta || product.acceptBackOrder) && (
                    <p className="mt-2 flex items-start gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                      <CalendarClock aria-hidden className="mt-0.5 shrink-0" size={16} />
                      {product.eta ? `Previsão de reposição no distribuidor: ${formatDate(product.eta)}. Você já pode incluir no orçamento.` : "Disponível sob encomenda. O prazo é confirmado no orçamento."}
                    </p>
                  )}
                  {product.endUserRequired && (
                    <p className="mt-2 flex items-start gap-2 rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-900">
                      <Info aria-hidden className="mt-0.5 shrink-0" size={16} />
                      O fabricante exige os dados da empresa que vai usar o produto. Vamos pedir essas informações no orçamento.
                    </p>
                  )}
                  <AddToQuoteButton product={{ sku: product.sku, name: product.name, brand: product.brand, price: product.price, state: shipToState, endUserRequired: product.endUserRequired }} />
                  <a className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-emerald-700 px-4 font-semibold text-emerald-800 transition hover:bg-emerald-50" data-analytics-event="store_buy_whatsapp" href={createWhatsappUrl(buyMessage(product, url))} rel="noopener noreferrer" target="_blank">
                    <MessageCircle aria-hidden size={18} /> Comprar pelo WhatsApp
                  </a>
                  <div className="mt-3"><CartLink /></div>
                  <p className="mt-4 text-xs leading-5 text-neutral-700">Venda exclusiva para empresas com CNPJ, faturada e entregue direto pelo distribuidor. Preço para entrega em {shipToState}, sujeito a confirmação de estoque, frete e impostos.</p>
                </>
              )}
            </div>

            {product.warehouses.length > 0 && (
              <div className="mt-6 rounded-lg border border-line bg-white p-5">
                <h2 className="flex items-center gap-2 font-semibold text-ink"><Warehouse aria-hidden size={18} /> Estoque por centro de distribuição</h2>
                <ul className="mt-3 divide-y divide-line text-sm">
                  {product.warehouses.slice(0, 8).map((entry) => (
                    <li className="flex justify-between gap-4 py-2" key={entry.location}>
                      <span className="text-neutral-700">{entry.location}</span>
                      <span className="font-semibold text-ink">{entry.quantity > 0 ? `${entry.quantity} un.` : entry.eta ? `Previsão ${formatDate(entry.eta)}` : "-"}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-neutral-600">O prazo de entrega depende do centro que atende o seu estado e é confirmado no orçamento.</p>
              </div>
            )}

            <Suspense><ProductSummary content={product.content} /></Suspense>

            {product.facts.length > 0 && (
              <div className="mt-8">
                <h2 className="text-xl font-semibold text-ink">Informações do produto</h2>
                <dl className="mt-3 divide-y divide-line border-y border-line text-sm">
                  {product.facts.map((fact) => (
                    <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-4 py-2.5" key={fact.label}>
                      <dt className="font-semibold text-ink">{fact.label}</dt>
                      <dd className="break-words text-neutral-700">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>

        <Suspense><ProductSpecs content={product.content} /></Suspense>
        {!product.discontinued && <Suspense><ProductData product={product} url={url} /></Suspense>}

        <Link className="site-text-link mt-12 mb-16" href="/loja">Ver mais produtos <ArrowRight aria-hidden size={16} /></Link>
      </div>
      <CartBar />
    </section>
  );
}

function Gallery({ images, name }: { images: string[]; name: string }) {
  return <ProductGalleryView images={images} name={name} />;
}

async function ProductGallery({ product }: { product: ProductDetail }) {
  const content = await product.content;
  return <Gallery images={content?.images.length ? content.images : product.image ? [product.image] : []} name={product.name} />;
}

async function ProductData({ product, url }: { product: ProductDetail; url: string }) {
  const content = await product.content;
  const images = (content?.images.length ? content.images : product.image ? [product.image] : []).map((image) => (image.startsWith("http") ? image : absoluteUrl(image)));
  return <JsonLd data={productSchema(product, { url, images, summary: content?.summary })} />;
}

async function ProductSummary({ content }: { content: ProductDetail["content"] }) {
  const summary = (await content)?.summary;
  if (!summary) return null;
  return (
    <div className="mt-8">
      <h2 className="text-xl font-semibold text-ink">Descrição</h2>
      <p className="mt-3 whitespace-pre-line leading-7 text-neutral-700">{summary}</p>
    </div>
  );
}

async function ProductSpecs({ content }: { content: ProductDetail["content"] }) {
  const specs = (await content)?.specs;
  if (!specs?.length) return null;
  return (
    <div className="mt-12">
      <h2 className="text-2xl font-semibold text-ink">Especificações técnicas</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        {specs.map((group) => (
          <div key={group.group}>
            <h3 className="font-semibold text-blue-700">{group.group}</h3>
            <dl className="mt-2 divide-y divide-line border-y border-line text-sm">
              {group.items.map((item) => (
                <div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-4 py-2" key={item.name}>
                  <dt className="text-neutral-700">{item.name}</dt>
                  <dd className="break-words text-ink">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-neutral-600">Especificações fornecidas pelo fabricante via Icecat.</p>
    </div>
  );
}
