"use client";

import { useActionState } from "react";
import { sendChatReply } from "../../actions";

export function ReplyForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(sendChatReply, undefined);
  return (
    <form action={action} className="mt-4">
      <input name="id" type="hidden" value={id} />
      <label className="block text-sm font-semibold text-ink" htmlFor="resposta">Responder pelo WhatsApp</label>
      <textarea className="mt-2 w-full rounded-md border border-line bg-white p-3 text-sm" defaultValue={state?.text} id="resposta" key={state?.sentAt ?? "novo"} maxLength={4000} name="text" required rows={3} />
      <p className="mt-1 text-xs text-neutral-700">Ao responder, você assume a conversa e a resposta automática para.</p>
      {state?.error && <p className="mt-2 text-sm font-semibold text-red-700" role="alert">{state.error}</p>}
      <button className="mt-2 cursor-pointer rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" disabled={pending} type="submit">{pending ? "Enviando..." : "Enviar"}</button>
    </form>
  );
}
