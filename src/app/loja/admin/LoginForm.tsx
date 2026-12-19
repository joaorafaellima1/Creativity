"use client";

import { useActionState } from "react";
import { LockKeyhole } from "lucide-react";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="mx-auto max-w-sm rounded-xl border border-line bg-white p-6">
      <h1 className="flex items-center gap-2 text-xl font-semibold text-ink"><LockKeyhole aria-hidden size={20} /> Painel da loja</h1>
      <p className="mt-2 text-sm text-neutral-700">Área interna da Creativity.</p>
      <label className="mt-5 block text-sm font-semibold text-ink">
        Senha
        <input autoComplete="current-password" className="mt-2 min-h-12 w-full rounded-md border border-neutral-400 px-3" name="password" required type="password" />
      </label>
      {state?.error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-900" role="alert">{state.error}</p>}
      <button className="site-button mt-5 w-full cursor-pointer disabled:opacity-70" disabled={pending} type="submit">{pending ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}
