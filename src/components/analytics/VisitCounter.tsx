"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

let last: string | undefined;

/** Conta a página no painel da loja. Não usa cookie nem guarda nada que identifique o visitante. */
export function VisitCounter() {
  const path = usePathname();
  useEffect(() => {
    if (path === last || path.startsWith("/loja/admin") || path.startsWith("/loja/proposta")) return;
    const first = last === undefined && !document.referrer.startsWith(`${window.location.origin}/`);
    last = path;
    navigator.sendBeacon?.("/api/visita", JSON.stringify({ path, first }));
  }, [path]);
  return null;
}
