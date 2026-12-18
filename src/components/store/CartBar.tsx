"use client";

import Link from "next/link";
import { ArrowRight, ShoppingCart } from "lucide-react";
import { priceBRL } from "@/lib/format";
import { cartTotal, useQuoteCart } from "@/components/store/quoteCart";

/** Barra fixa no rodapé com o resumo do orçamento, visível quando há itens. */
export function CartBar() {
  const items = useQuoteCart();
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  if (!count) return null;
  const total = cartTotal(items);
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 shadow-[0_-8px_24px_rgb(9_44_75/0.08)] backdrop-blur">
      <div className="site-container flex items-center justify-between gap-4 py-3 pr-20 lg:pr-24">
        <p className="flex items-center gap-3 text-sm text-ink">
          <span className="grid size-10 place-items-center rounded-full bg-blue-50 text-blue-700"><ShoppingCart aria-hidden size={18} /></span>
          <span>
            <strong>{count} {count === 1 ? "item" : "itens"}</strong> no orçamento
            {total > 0 && <span className="block text-neutral-700">Total estimado {priceBRL(total)}</span>}
          </span>
        </p>
        <Link className="site-button" href="/loja/orcamento">Ver orçamento <ArrowRight aria-hidden size={17} /></Link>
      </div>
    </div>
  );
}
