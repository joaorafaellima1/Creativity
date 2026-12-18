"use client";

import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { addToCart, type CartItem } from "@/components/store/quoteCart";

export function AddToQuoteButton({ product }: { product: Omit<CartItem, "quantity"> }) {
  const [added, setAdded] = useState(false);
  return (
    <button
      className="site-button mt-4 w-full cursor-pointer"
      type="button"
      onClick={() => {
        addToCart(product);
        setAdded(true);
        trackEvent("add_to_quote", { item_id: product.sku, item_brand: product.brand, value: product.price ?? undefined, currency: "BRL" });
        window.setTimeout(() => setAdded(false), 1800);
      }}
    >
      {added ? "Adicionado" : "Adicionar ao orçamento"}
      {added ? <Check aria-hidden size={17} /> : <Plus aria-hidden size={17} />}
    </button>
  );
}
