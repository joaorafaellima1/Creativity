"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const signs = ["pointermove", "pointerdown", "touchstart", "wheel", "keydown"] as const;
let last: string | undefined;
let person = false;

/**
 * Conta a página no painel da loja. Não usa cookie nem guarda nada que identifique o visitante.
 * Só conta depois do primeiro gesto da pessoa: robôs abrem a página, mas não rolam, tocam nem digitam.
 */
export function VisitCounter() {
  const path = usePathname();
  useEffect(() => {
    if (path === last || path.startsWith("/loja/admin") || path.startsWith("/loja/proposta")) return;
    const stop = () => signs.forEach((sign) => window.removeEventListener(sign, count));
    function count(event?: Event) {
      if (event && !event.isTrusted) return;
      stop();
      person = true;
      const first = last === undefined && !document.referrer.startsWith(`${window.location.origin}/`);
      last = path;
      navigator.sendBeacon?.("/api/visita", JSON.stringify({ path, first }));
    }
    if (person) count();
    else signs.forEach((sign) => window.addEventListener(sign, count, { passive: true }));
    return stop;
  }, [path]);
  return null;
}
