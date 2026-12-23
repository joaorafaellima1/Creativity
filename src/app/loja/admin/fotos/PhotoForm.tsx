"use client";

import { useActionState } from "react";
import { saveProductImage } from "../actions";

export function PhotoForm({ sku, hasManual }: { sku: string; hasManual: boolean }) {
  const [state, action, pending] = useActionState(saveProductImage, undefined);
  return (
    <form action={action} className="mt-3 grid gap-2 text-sm">
      <input name="sku" type="hidden" value={sku} />
      <label className="font-semibold text-ink">Enviar foto
        <input accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-semibold file:text-blue-800" name="file" type="file" />
      </label>
      <label className="font-semibold text-ink">ou link da foto (https)
        <input className="mt-1 min-h-10 w-full rounded-md border border-neutral-400 px-2 font-normal" name="url" placeholder="https://..." type="url" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button className="site-button cursor-pointer !min-h-10 !px-4 disabled:opacity-70" disabled={pending} type="submit">{pending ? "Salvando…" : "Salvar foto"}</button>
        {hasManual && <button className="cursor-pointer rounded-md px-3 text-sm font-semibold text-red-700 hover:bg-red-50" disabled={pending} name="remove" type="submit" value="1">Remover</button>}
      </div>
      {state?.message && <p className="text-emerald-700">{state.message}</p>}
      {state?.error && <p className="text-red-700" role="alert">{state.error}</p>}
    </form>
  );
}
