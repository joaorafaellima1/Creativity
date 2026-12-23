import Link from "next/link";
import { cookies } from "next/headers";
import { Package, Search } from "lucide-react";
import { isAdmin } from "@/lib/store/admin";
import { getCatalog } from "@/lib/store/catalog";
import { normalizeState, stateCookie } from "@/lib/store/cnpj.mjs";
import { getManualImages } from "@/lib/store/storage";
import { PhotoForm } from "./PhotoForm";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ q?: string; pagina?: string; todas?: string }> };

export default async function AdminPhotosPage({ searchParams }: Props) {
  if (!(await isAdmin())) return null;
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 80);
  const page = Math.max(1, Math.min(200, Number.parseInt(params.pagina ?? "", 10) || 1));
  const showAll = params.todas === "1";
  const [catalog, manual] = await Promise.all([getCatalog(query, page, normalizeState((await cookies()).get(stateCookie)?.value)), getManualImages()]);
  const withPhotos = await Promise.all(catalog.products.map(async (product) => ({ ...product, image: product.image ?? (await product.photo) })));
  const products = showAll ? withPhotos : withPhotos.filter((product) => !product.image);
  const href = (changes: Record<string, string>) => `/loja/admin/fotos?${new URLSearchParams({ ...(query ? { q: query } : {}), ...(showAll ? { todas: "1" } : {}), pagina: String(page), ...changes })}`;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-ink">Fotos dos produtos</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-neutral-700">A loja usa primeiro a foto enviada aqui e, se não houver, a do Icecat. Busque como na loja e complete os produtos sem foto. Use fotos do material oficial do fabricante ou do distribuidor. Formatos JPG, PNG ou WebP, até 3 MB.</p>
      <form action="/loja/admin/fotos" className="mt-4 flex max-w-xl overflow-hidden rounded-lg border border-line bg-white p-1">
        <Search aria-hidden className="ml-2 self-center text-neutral-500" size={18} />
        <input className="min-h-11 w-full px-3 outline-none" defaultValue={query} name="q" placeholder="Produto, marca ou código" type="search" />
        {showAll && <input name="todas" type="hidden" value="1" />}
        <button className="site-button cursor-pointer" type="submit">Buscar</button>
      </form>
      <p className="mt-3 text-sm text-neutral-700">
        {showAll ? "Mostrando todos os produtos desta página." : `Mostrando os ${products.length} sem foto de ${catalog.products.length} produtos em estoque nesta página.`}{" "}
        <Link className="font-semibold text-blue-700 underline" href={href({ todas: showAll ? "" : "1", pagina: "1" })}>{showAll ? "Ver só os sem foto" : "Ver todos"}</Link>
      </p>
      {catalog.error && <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-900">{catalog.error}</p>}
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {products.map((product) => {
          const current = manual[product.sku.toUpperCase()];
          return (
            <li className="rounded-lg border border-line bg-white p-4" key={product.sku}>
              <div className="flex gap-3">
                <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-mist">
                  {/* eslint-disable-next-line @next/next/no-img-element -- foto do painel ou do Icecat */}
                  {product.image ? <img alt="" className="size-full object-contain" src={product.image} /> : <Package aria-hidden className="text-blue-700/50" size={32} />}
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-semibold text-ink">{product.name}</p>
                  <p className="mt-1 text-xs text-neutral-600">{[product.brand, product.vendorPartNumber, product.sku].filter(Boolean).join(" · ")}</p>
                  <p className="mt-1 text-xs text-neutral-600">{current ? (current.kind === "upload" ? "Foto enviada no painel" : "Link definido no painel") : product.image ? "Foto do Icecat" : "Sem foto"}</p>
                </div>
              </div>
              <PhotoForm hasManual={Boolean(current)} sku={product.sku} />
            </li>
          );
        })}
      </ul>
      {!products.length && !catalog.error && <p className="mt-5 rounded-lg border border-dashed border-line bg-white p-6 text-sm text-neutral-700">Todos os produtos desta página já têm foto. Veja a próxima página ou faça outra busca.</p>}
      {catalog.totalPages > 1 && (
        <nav className="mt-6 flex items-center justify-between rounded-lg border border-line bg-white px-4 py-3 text-sm">
          {page > 1 ? <Link className="site-text-link" href={href({ pagina: String(page - 1) })}>Anterior</Link> : <span />}
          <span>Página {page} de {catalog.totalPages}</span>
          {page < catalog.totalPages ? <Link className="site-text-link" href={href({ pagina: String(page + 1) })}>Próxima</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
