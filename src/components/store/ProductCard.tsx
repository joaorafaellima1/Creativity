import { Suspense } from "react";
import Link from "next/link";
import { AddToQuoteButton } from "@/components/store/AddToQuoteButton";
import { CategoryIcon } from "@/components/store/CategoryIcon";
import { priceBRL } from "@/lib/format";
import type { StoreProduct } from "@/lib/store/catalog";

function Photo({ src }: { src: string }) {
  // absolute: uma foto em pé não pode esticar o cartão e desalinhar a fileira.
  // eslint-disable-next-line @next/next/no-img-element -- imagem externa do Icecat
  return <img alt="" className="absolute inset-0 size-full object-contain p-5 transition group-hover:scale-[1.03]" decoding="async" loading="lazy" src={src} />;
}

async function PendingPhoto({ photo, children }: { photo: Promise<string | null>; children: React.ReactNode }) {
  const src = await photo;
  return src ? <Photo src={src} /> : children;
}

export function ProductCard({ product, state }: { product: StoreProduct; state: string }) {
  const href = `/loja/produto/${encodeURIComponent(product.sku)}`;
  const icon = <CategoryIcon category={`${product.category ?? ""} ${product.name}`} />;
  const available = product.stock.status === "disponivel";
  return (
    <li className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-white transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-900/5">
      <Link aria-hidden className="relative grid aspect-[4/3] place-items-center bg-gradient-to-b from-mist to-white" href={href} prefetch={false} tabIndex={-1}>
        {product.image ? <Photo src={product.image} /> : product.photo ? <Suspense fallback={icon}><PendingPhoto photo={product.photo}>{icon}</PendingPhoto></Suspense> : icon}
        <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold ${available ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" : "bg-neutral-100 text-neutral-700"}`}>
          {product.stock.label}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <p className="truncate text-xs font-semibold uppercase tracking-wide text-blue-700">{product.brand || "Fabricante"}</p>
        <h2 className="mt-1.5 line-clamp-3 min-h-[4.5rem] text-[0.95rem] font-semibold leading-6 text-ink">
          <Link className="after:absolute after:inset-0 hover:text-blue-700" href={href} prefetch={false}>{product.name}</Link>
        </h2>
        <p className="mt-1 truncate text-xs text-neutral-600">{product.category ? `${product.category} · ` : ""}Cód. {product.vendorPartNumber || product.sku}</p>
        <div className="mt-auto pt-4">
          <p className="text-2xl font-semibold tracking-tight text-ink">{product.price !== null ? priceBRL(product.price) : "Sob consulta"}</p>
          {product.price !== null && <p className="text-xs text-neutral-600">Preço para CNPJ · entrega em {state}</p>}
          <div className="relative z-10">
            <AddToQuoteButton product={{ sku: product.sku, name: product.name, brand: product.brand, price: product.price, state, endUserRequired: product.endUserRequired }} />
          </div>
        </div>
      </div>
    </li>
  );
}
