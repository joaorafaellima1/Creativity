"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { brazilianStates, stateCookie } from "@/lib/store/cnpj.mjs";

/** Estado de entrega: a Ingram Brasil muda o preço conforme a UF de destino. */
export function StateSelect({ value }: { value: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <label className="flex items-center gap-2 text-sm font-semibold text-ink">
      Entrega em
      <select
        aria-busy={pending}
        className="min-h-12 rounded-md border border-neutral-400 bg-white px-3 text-base font-normal"
        defaultValue={value}
        onChange={(event) => {
          document.cookie = `${stateCookie}=${event.target.value}; path=/; max-age=31536000; samesite=lax`;
          startTransition(() => router.refresh());
        }}
      >
        {brazilianStates.map((uf) => <option key={uf}>{uf}</option>)}
      </select>
    </label>
  );
}
