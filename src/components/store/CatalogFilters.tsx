"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";

type Option = { value: string; label: string };
type Props = { query: string; category?: string; vendor?: string; categories: Option[]; vendors: Option[] };

/** Filtros por categoria e fabricante. Mudar um filtro volta para a primeira página. */
export function CatalogFilters({ query, category, vendor, categories, vendors }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const go = (next: { categoria?: string; fabricante?: string }) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    const categoria = "categoria" in next ? next.categoria : category;
    const fabricante = "fabricante" in next ? next.fabricante : vendor;
    if (categoria) params.set("categoria", categoria);
    if (fabricante) params.set("fabricante", fabricante);
    startTransition(() => router.push(`/loja${params.size ? `?${params}` : ""}`));
  };
  const selectClass = "min-h-11 w-full rounded-md border border-neutral-400 bg-white px-3 text-sm text-ink sm:w-56";

  return (
    <div aria-busy={pending} className="mt-5 flex flex-col gap-3 rounded-xl border border-line bg-white p-3 sm:flex-row sm:flex-wrap sm:items-center">
      <span className="flex items-center gap-2 text-sm font-semibold text-ink"><SlidersHorizontal aria-hidden size={16} /> Filtrar</span>
      <label className="sr-only" htmlFor="filtro-categoria">Categoria</label>
      <select className={selectClass} id="filtro-categoria" onChange={(event) => go({ categoria: event.target.value })} value={category ?? ""}>
        <option value="">Todas as categorias</option>
        {categories.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <label className="sr-only" htmlFor="filtro-fabricante">Fabricante</label>
      <select className={selectClass} id="filtro-fabricante" onChange={(event) => go({ fabricante: event.target.value })} value={vendor ?? ""}>
        <option value="">Todos os fabricantes</option>
        {vendors.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {(category || vendor) && (
        <button className="flex min-h-11 cursor-pointer items-center gap-1 rounded-md px-3 text-sm font-semibold text-blue-700 hover:bg-blue-50" onClick={() => go({ categoria: "", fabricante: "" })} type="button">
          <X aria-hidden size={16} /> Limpar filtros
        </button>
      )}
      {pending && <span className="text-sm text-neutral-600">Atualizando…</span>}
    </div>
  );
}
