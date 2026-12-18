"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useQuoteCart } from "@/components/store/quoteCart";

export function CartLink() {
  const items = useQuoteCart();
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <Link className="site-button site-button-outline-dark" href="/loja/orcamento">
      <ShoppingCart aria-hidden size={17} />
      Meu orçamento{count ? ` (${count})` : ""}
    </Link>
  );
}
