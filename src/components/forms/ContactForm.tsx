"use client";

import type { FormEvent } from "react";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, LoaderCircle, Mail, MessageCircle } from "lucide-react";
import { company, createWhatsappUrl } from "@/config/company";
import { trackEvent } from "@/lib/analytics";

const configuredEndpoint = process.env.NEXT_PUBLIC_CONTACT_FORM_ENDPOINT?.trim();
const endpoint = configuredEndpoint?.startsWith("https://") ? configuredEndpoint : undefined;

const interests = [
  "Infraestrutura e suporte", "Segurança e backup", "Cloud e licenciamento Microsoft",
  "Dados e Business Intelligence", "IA e automação", "Sistemas e integrações", "Diagnóstico de TI",
];

const inputClass = "mt-2 min-h-12 w-full rounded-md border border-neutral-400 bg-white px-3 py-3 text-base font-normal text-ink transition focus:border-blue-700";

type Feedback = { text: string; kind: "success" | "error" | "whatsapp"; whatsapp?: string };

export function ContactForm() {
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>();
  const pending = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    if (data.get("website") || data.get("consent") !== "aceito") return;

    const lines = [
      ["Nome", "name"], ["Empresa", "company"], ["E-mail", "email"],
      ["Telefone", "phone"], ["Interesse", "interest"], ["Desafio", "challenge"],
    ].flatMap(([label, key]) => {
      const value = String(data.get(key) ?? "").trim();
      return value ? [`${label}: ${value}`] : [];
    });
    const whatsapp = createWhatsappUrl(["Olá, gostaria de falar com a Creativity.", ...lines].join("\n"));
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;

    if (!endpoint && submitter?.value === "email") {
      const subject = `Contato pelo site: ${String(data.get("company") ?? "").trim() || "nova solicitação"}`;
      window.location.href = `mailto:${company.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
      setFeedback({ kind: "success", text: `Seu programa de e-mail foi aberto com a mensagem preenchida. Se ele não abrir, escreva para ${company.email}.` });
      trackEvent("contact_form_email", { method: "email" });
      return;
    }

    if (!endpoint) {
      window.open(whatsapp, "_blank", "noopener,noreferrer");
      setFeedback({ kind: "whatsapp", text: "Mensagem preparada. Revise e envie pelo WhatsApp.", whatsapp });
      trackEvent("contact_form_whatsapp", { method: "whatsapp" });
      return;
    }

    pending.current = true;
    setSending(true);
    setFeedback(undefined);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error("Falha de envio");
      setFeedback({ kind: "success", text: "Mensagem enviada. A Creativity retornará pelo e-mail informado." });
      form.reset();
      trackEvent("contact_form_submit", { mode: "endpoint" });
    } catch {
      setFeedback({ kind: "error", text: "O envio não foi confirmado. Tente novamente ou continue pelo WhatsApp.", whatsapp });
      trackEvent("contact_form_error");
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  return (
    <form className="rounded-lg border border-line bg-white p-5 sm:p-8" method="post" onSubmit={handleSubmit}>
      <h2 className="text-2xl font-semibold text-ink">Como podemos ajudar?</h2>
      <p className="mt-2 text-sm text-neutral-700">Campos marcados com <span aria-hidden className="font-semibold text-red-700">*</span><span className="sr-only">asterisco</span> são obrigatórios.</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Field label="Nome" required><input className={inputClass} name="name" autoComplete="name" maxLength={100} required /></Field>
        <Field label="Empresa" required><input className={inputClass} name="company" autoComplete="organization" maxLength={120} required /></Field>
        <Field label="E-mail" required><input className={inputClass} name="email" type="email" autoComplete="email" maxLength={254} required /></Field>
        <Field label="Telefone ou WhatsApp"><input className={inputClass} name="phone" type="tel" autoComplete="tel" maxLength={32} /></Field>
      </div>
      <div hidden><label>Site<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="mt-5 grid gap-5">
        <Field label="Qual é seu interesse?">
          <select className={inputClass} name="interest" defaultValue="">
            <option value="">Selecione uma área</option>
            {interests.map((interest) => <option key={interest}>{interest}</option>)}
          </select>
        </Field>
        <Field label="Descreva o que sua empresa precisa" required>
          <textarea className={`${inputClass} min-h-28 resize-y`} name="challenge" rows={3} maxLength={600} required />
        </Field>
      </div>
      <div className="mt-5 flex items-start gap-3">
        <input className="mt-1 size-5 shrink-0 accent-blue-700" id="contact-consent" type="checkbox" name="consent" value="aceito" required />
        <p className="text-sm leading-6 text-neutral-700">
          <label htmlFor="contact-consent">Autorizo o uso dos meus dados para retorno sobre esta solicitação. <span aria-hidden className="font-semibold text-red-700">*</span></label>{" "}
          <Link className="font-semibold text-blue-700 underline" href="/politica-de-privacidade">Política de Privacidade</Link>.
        </p>
      </div>
      {endpoint ? (
        <button className="site-button mt-6 cursor-pointer disabled:cursor-wait disabled:opacity-70" disabled={sending} type="submit">
          {sending ? "Enviando…" : "Enviar solicitação"}
          {sending ? <LoaderCircle aria-hidden className="animate-spin" size={17} /> : <ArrowRight aria-hidden size={17} />}
        </button>
      ) : (
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="site-button cursor-pointer" name="channel" type="submit" value="email">
            Enviar por e-mail <Mail aria-hidden size={17} />
          </button>
          <button className="site-button site-button-outline-dark cursor-pointer" name="channel" type="submit" value="whatsapp">
            Continuar pelo WhatsApp <MessageCircle aria-hidden size={17} />
          </button>
        </div>
      )}
      <div aria-live="polite">
        {feedback && (
          <div className={`mt-4 rounded-md px-4 py-3 text-sm leading-6 ${feedback.kind === "error" ? "bg-red-50 text-red-900" : "bg-mist text-ink"}`}>
            <p>{feedback.text}</p>
            {feedback.whatsapp && <a className="site-text-link mt-2 underline" href={feedback.whatsapp} target="_blank" rel="noopener noreferrer">Abrir WhatsApp <ArrowRight aria-hidden size={16} /></a>}
          </div>
        )}
      </div>
    </form>
  );
}

function Field({ label, required = false, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-ink">
      {label}
      {required && <span aria-hidden className="ml-0.5 text-red-700">*</span>}
      {children}
    </label>
  );
}
