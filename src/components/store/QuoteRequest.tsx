"use client";

import type { FormEvent } from "react";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, LoaderCircle, Mail, MessageCircle, Minus, Plus, Trash2 } from "lucide-react";
import { company, createWhatsappUrl } from "@/config/company";
import { trackEvent } from "@/lib/analytics";
import { priceBRL } from "@/lib/format";
import { formatCnpj, isValidCnpj } from "@/lib/store/cnpj.mjs";
import { MICROSOFT_SERVICE } from "@/lib/store/cloud-labels";
import { cartTotal, clearCart, setQuantity, useQuoteCart, type CartItem } from "@/components/store/quoteCart";

const configuredEndpoint = process.env.NEXT_PUBLIC_CONTACT_FORM_ENDPOINT?.trim();
const endpoint = configuredEndpoint?.startsWith("https://") ? configuredEndpoint : undefined;

const inputClass = "mt-2 min-h-12 w-full rounded-md border border-neutral-400 bg-white px-3 py-3 text-base font-normal text-ink transition focus:border-blue-700";

type Feedback = { text: string; kind: "success" | "error" | "whatsapp"; whatsapp?: string };

/** Registra o orçamento no painel da Creativity e devolve o número. Se falhar, o envio segue sem número. */
async function registerQuote(data: FormData, items: CartItem[], channel: string) {
  try {
    const field = (key: string) => String(data.get(key) ?? "").trim();
    const response = await fetch("/api/loja/orcamentos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        channel,
        customer: { name: field("name"), company: field("company"), cnpj: field("cnpj"), email: field("email"), phone: field("phone"), city: field("city"), notes: field("notes") },
        cloud: field("cloudStreet")
          ? { tenant: field("cloudTenant") === "existing" ? "existing" : "new", domainPrefix: field("cloudDomain"), msAccountId: field("cloudAccount"), street: field("cloudStreet"), district: field("cloudDistrict"), city: field("cloudCity"), state: field("cloudState"), postalCode: field("cloudPostalCode"), mcaAccepted: data.get("cloudMca") === "aceito" }
          : undefined,
        endUser: field("endUserCompany") ? { company: field("endUserCompany"), cnpj: field("endUserCnpj"), contact: field("endUserContact"), email: field("endUserEmail") } : undefined,
        items: items.map((item) => ({ sku: item.sku, name: item.name, quantity: item.quantity, price: item.price, state: item.state })),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return undefined;
    const body = (await response.json()) as { number?: string };
    return body.number;
  } catch {
    return undefined;
  }
}

function describeItems(items: CartItem[]) {
  const lines = items.map((item) => `- ${item.quantity}x ${item.name} (cód. ${item.sku})${item.price !== null ? ` — ${priceBRL(item.price)} cada` : " — sob consulta"}`);
  const total = cartTotal(items);
  return [...lines, total ? `Total estimado: ${priceBRL(total)}` : ""].filter(Boolean);
}

export function QuoteRequest() {
  const items = useQuoteCart();
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>();
  const pending = useRef(false);
  const total = cartTotal(items);
  const hasConsult = items.some((item) => item.price === null);
  const states = [...new Set(items.map((item) => item.state).filter(Boolean))];
  const [cnpj, setCnpj] = useState("");
  const [endUserCnpj, setEndUserCnpj] = useState("");
  const needsEndUser = items.some((item) => item.endUserRequired);
  const hasCloud = items.some((item) => item.sku.startsWith("nuvem-"));
  const hasMicrosoft = items.some((item) => item.sku.startsWith("nuvem-") && item.brand === MICROSOFT_SERVICE);
  const [tenant, setTenant] = useState<"new" | "existing">("new");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !items.length) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    if (data.get("website") || data.get("consent") !== "aceito") return;
    if (!isValidCnpj(data.get("cnpj"))) {
      setFeedback({ kind: "error", text: "Informe um CNPJ válido. A loja vende apenas para empresas." });
      form.querySelector<HTMLInputElement>("input[name=cnpj]")?.focus();
      return;
    }
    if (needsEndUser && data.get("endUserCnpj") && !isValidCnpj(data.get("endUserCnpj"))) {
      setFeedback({ kind: "error", text: "O CNPJ do usuário final não é válido." });
      form.querySelector<HTMLInputElement>("input[name=endUserCnpj]")?.focus();
      return;
    }
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    pending.current = true;
    setSending(true);
    const number = await registerQuote(data, items, endpoint ? "formulario" : submitter?.value === "email" ? "email" : "whatsapp");
    pending.current = false;
    setSending(false);

    const customer = [
      ["Nome", "name"], ["Empresa", "company"], ["CNPJ", "cnpj"], ["E-mail", "email"],
      ["Telefone", "phone"], ["Cidade/UF", "city"], ["Observações", "notes"],
      ["Usuário final", "endUserCompany"], ["CNPJ do usuário final", "endUserCnpj"], ["Contato do usuário final", "endUserContact"], ["E-mail do usuário final", "endUserEmail"],
    ].flatMap(([label, key]) => {
      const value = String(data.get(key) ?? "").trim();
      return value ? [`${label}: ${value}`] : [];
    });
    const lines = [number ? `Pedido de orçamento pela loja nº ${number}` : "Pedido de orçamento pela loja", states.length ? `Preços consultados para entrega em: ${states.join(", ")}` : "", "", ...describeItems(items), "", ...customer].filter((line, index) => line || index > 1);
    const whatsapp = createWhatsappUrl(lines.join("\n"));
    const analytics = { value: total || undefined, currency: "BRL", items: items.length };

    if (!endpoint && submitter?.value === "email") {
      const subject = `Orçamento${number ? ` ${number}` : ""} pela loja: ${String(data.get("company") ?? "").trim() || "nova solicitação"}`;
      window.location.assign(`mailto:${company.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`);
      setFeedback({ kind: "success", text: `${number ? `Orçamento nº ${number}. ` : ""}Seu programa de e-mail foi aberto com o orçamento preenchido. Se ele não abrir, escreva para ${company.email}.` });
      trackEvent("quote_request_email", analytics);
      return;
    }

    if (!endpoint) {
      window.open(whatsapp, "_blank", "noopener,noreferrer");
      setFeedback({ kind: "whatsapp", text: `${number ? `Orçamento nº ${number} preparado.` : "Orçamento preparado."} Revise e envie pelo WhatsApp.`, whatsapp });
      trackEvent("quote_request_whatsapp", analytics);
      return;
    }

    pending.current = true;
    setSending(true);
    setFeedback(undefined);
    data.set("interest", "Loja: pedido de orçamento");
    data.set("challenge", lines.join("\n"));
    try {
      const response = await fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error("Falha de envio");
      setFeedback({ kind: "success", text: `${number ? `Orçamento nº ${number} enviado.` : "Pedido de orçamento enviado."} A Creativity confirma valores, frete e prazo pelo e-mail informado.` });
      trackEvent("quote_request_submit", analytics);
      form.reset();
      setCnpj("");
      clearCart();
    } catch {
      setFeedback({ kind: "error", text: "O envio não foi confirmado. Tente novamente ou continue pelo WhatsApp.", whatsapp });
      trackEvent("quote_request_error");
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  if (!items.length && feedback?.kind !== "success") {
    return (
      <div className="rounded-lg border border-line bg-white p-6 sm:p-8">
        <h2 className="text-2xl font-semibold text-ink">Seu orçamento está vazio</h2>
        <p className="mt-3 leading-7 text-neutral-700">Escolha os produtos na loja e volte aqui para enviar o pedido.</p>
        <Link className="site-button mt-6" href="/loja">Ver produtos <ArrowRight aria-hidden size={17} /></Link>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <section aria-labelledby="quote-items" className="rounded-lg border border-line bg-white p-5 sm:p-8">
        <h2 className="text-2xl font-semibold text-ink" id="quote-items">Itens</h2>
        <ul className="mt-4 divide-y divide-line">
          {items.map((item) => (
            <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between" key={item.sku}>
              <div className="min-w-0">
                <p className="font-semibold leading-6 text-ink">{item.name}</p>
                <p className="text-sm text-neutral-700">{item.brand ? `${item.brand} · ` : ""}Cód. {item.sku} · {item.price !== null ? priceBRL(item.price) : "Sob consulta"}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button aria-label={`Diminuir quantidade de ${item.name}`} className="grid size-10 cursor-pointer place-items-center rounded-md border border-line hover:border-blue-700" onClick={() => setQuantity(item.sku, item.quantity - 1)} type="button"><Minus aria-hidden size={16} /></button>
                <input aria-label={`Quantidade de ${item.name}`} className="h-10 w-16 rounded-md border border-neutral-400 text-center" inputMode="numeric" min={1} max={999} onChange={(event) => setQuantity(item.sku, Number(event.target.value) || 1)} type="number" value={item.quantity} />
                <button aria-label={`Aumentar quantidade de ${item.name}`} className="grid size-10 cursor-pointer place-items-center rounded-md border border-line hover:border-blue-700" onClick={() => setQuantity(item.sku, item.quantity + 1)} type="button"><Plus aria-hidden size={16} /></button>
                <button aria-label={`Remover ${item.name}`} className="grid size-10 cursor-pointer place-items-center rounded-md text-red-700 hover:bg-red-50" onClick={() => setQuantity(item.sku, 0)} type="button"><Trash2 aria-hidden size={16} /></button>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-line pt-4">
          <p className="flex justify-between text-lg font-semibold text-ink"><span>Total estimado</span><span>{priceBRL(total)}</span></p>
          <p className="mt-2 text-sm leading-6 text-neutral-700">
            {hasConsult ? "Itens sob consulta não entram no total. " : ""}{states.length ? `Preços para entrega em ${states.join(", ")}. ` : ""}Valores sujeitos a confirmação de estoque, frete e impostos. Venda exclusiva para CNPJ, com nota fiscal emitida pelo distribuidor.
          </p>
        </div>
      </section>

      <form className="rounded-lg border border-line bg-white p-5 sm:p-8" method="post" onSubmit={handleSubmit}>
        <h2 className="text-2xl font-semibold text-ink">Dados para o orçamento</h2>
        <div className="mt-6 grid gap-5">
          <Field label="Nome" required><input className={inputClass} name="name" autoComplete="name" maxLength={100} required /></Field>
          <Field label="Empresa" required><input className={inputClass} name="company" autoComplete="organization" maxLength={120} required /></Field>
          <Field label="CNPJ" required><input className={inputClass} name="cnpj" inputMode="numeric" maxLength={18} onChange={(event) => setCnpj(formatCnpj(event.target.value))} pattern="\d{2}\.?\d{3}\.?\d{3}/?\d{4}-?\d{2}" placeholder="00.000.000/0000-00" required value={cnpj} /></Field>
          <Field label="E-mail" required><input className={inputClass} name="email" type="email" autoComplete="email" maxLength={254} required /></Field>
          <Field label="Telefone ou WhatsApp"><input className={inputClass} name="phone" type="tel" autoComplete="tel" maxLength={32} /></Field>
          <Field label="Cidade/UF de entrega" required><input className={inputClass} name="city" autoComplete="address-level2" maxLength={80} required /></Field>
          <Field label="Observações"><textarea className={`${inputClass} min-h-24 resize-y`} name="notes" rows={3} maxLength={600} /></Field>
        </div>
        {needsEndUser && (
          <fieldset className="mt-6 rounded-md border border-blue-200 bg-blue-50/50 p-4">
            <legend className="px-1 text-sm font-semibold text-ink">Usuário final</legend>
            <p className="text-sm leading-6 text-neutral-700">Alguns itens exigem os dados da empresa que vai usar o produto (licenças e garantias). Preencha se for diferente da sua empresa.</p>
            <div className="mt-4 grid gap-4">
              <Field label="Empresa"><input className={inputClass} name="endUserCompany" maxLength={120} /></Field>
              <Field label="CNPJ"><input className={inputClass} name="endUserCnpj" inputMode="numeric" maxLength={18} onChange={(event) => setEndUserCnpj(formatCnpj(event.target.value))} placeholder="00.000.000/0000-00" value={endUserCnpj} /></Field>
              <Field label="Contato"><input className={inputClass} name="endUserContact" maxLength={100} /></Field>
              <Field label="E-mail"><input className={inputClass} name="endUserEmail" type="email" maxLength={254} /></Field>
            </div>
          </fieldset>
        )}
        {hasCloud && (
          <fieldset className="mt-6 rounded-md border border-blue-200 bg-blue-50/50 p-4">
            <legend className="px-1 text-sm font-semibold text-ink">Ativação das assinaturas</legend>
            <p className="text-sm leading-6 text-neutral-700">Com estes dados, a Creativity faz o pedido no distribuidor sem precisar pedir nada de novo. O responsável pelo contrato é a pessoa informada acima (nome, e-mail e telefone).</p>
            <div className="mt-4 grid gap-4">
              <Field label="Endereço (rua e número)" required><input className={inputClass} name="cloudStreet" autoComplete="street-address" maxLength={160} required /></Field>
              <Field label="Bairro"><input className={inputClass} name="cloudDistrict" maxLength={80} /></Field>
              <div className="grid gap-4 sm:grid-cols-[1fr_6rem]">
                <Field label="Cidade" required><input className={inputClass} name="cloudCity" autoComplete="address-level2" maxLength={80} required /></Field>
                <Field label="UF" required><input className={`${inputClass} uppercase`} name="cloudState" autoComplete="address-level1" maxLength={2} minLength={2} pattern="[A-Za-z]{2}" required /></Field>
              </div>
              <Field label="CEP" required><input className={inputClass} name="cloudPostalCode" autoComplete="postal-code" inputMode="numeric" maxLength={9} pattern="\d{5}-?\d{3}" placeholder="00000-000" required /></Field>
              {hasMicrosoft && (
                <>
                  <div className="text-sm font-semibold text-ink">
                    Conta Microsoft da empresa
                    <label className="mt-2 flex items-center gap-2 font-normal"><input checked={tenant === "new"} className="size-4 accent-blue-700" name="cloudTenant" onChange={() => setTenant("new")} type="radio" value="new" /> Criar uma conta nova</label>
                    <label className="mt-1 flex items-center gap-2 font-normal"><input checked={tenant === "existing"} className="size-4 accent-blue-700" name="cloudTenant" onChange={() => setTenant("existing")} type="radio" value="existing" /> Já temos Microsoft 365 ou Azure</label>
                  </div>
                  {tenant === "new" ? (
                    <Field label="Nome do domínio da conta nova" required>
                      <span className="mt-2 flex items-center gap-2"><input className={`${inputClass} mt-0`} name="cloudDomain" maxLength={27} pattern="[A-Za-z0-9]{3,27}" placeholder="suaempresa" required /><span className="shrink-0 font-normal text-neutral-700">.onmicrosoft.com</span></span>
                    </Field>
                  ) : (
                    <Field label="Domínio da conta atual (ex.: suaempresa.onmicrosoft.com)" required><input className={inputClass} name="cloudAccount" maxLength={120} required /></Field>
                  )}
                  <div className="flex items-start gap-3">
                    <input className="mt-1 size-5 shrink-0 accent-blue-700" id="cloud-mca" name="cloudMca" required type="checkbox" value="aceito" />
                    <p className="text-sm leading-6 text-neutral-700">
                      <label htmlFor="cloud-mca">Li e aceito, em nome da empresa, o</label>{" "}
                      <a className="font-semibold text-blue-700 underline" href="https://www.microsoft.com/licensing/docs/customeragreement" rel="noopener noreferrer" target="_blank">Contrato de Cliente da Microsoft</a>.
                    </p>
                  </div>
                </>
              )}
            </div>
          </fieldset>
        )}
        <div hidden><label>Site<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <div className="mt-5 flex items-start gap-3">
          <input className="mt-1 size-5 shrink-0 accent-blue-700" id="quote-consent" type="checkbox" name="consent" value="aceito" required />
          <p className="text-sm leading-6 text-neutral-700">
            <label htmlFor="quote-consent">Autorizo o uso dos meus dados para retorno sobre este orçamento.</label>{" "}
            <Link className="font-semibold text-blue-700 underline" href="/politica-de-privacidade">Política de Privacidade</Link>.
          </p>
        </div>
        {endpoint ? (
          <button className="site-button mt-6 w-full cursor-pointer disabled:cursor-wait disabled:opacity-70" disabled={sending} type="submit">
            {sending ? "Enviando…" : "Enviar pedido de orçamento"}
            {sending ? <LoaderCircle aria-hidden className="animate-spin" size={17} /> : <ArrowRight aria-hidden size={17} />}
          </button>
        ) : (
          <div className="mt-6 flex flex-wrap gap-3">
            <button className="site-button cursor-pointer disabled:cursor-wait disabled:opacity-70" disabled={sending} name="channel" type="submit" value="email">Enviar por e-mail <Mail aria-hidden size={17} /></button>
            <button className="site-button site-button-outline-dark cursor-pointer disabled:cursor-wait disabled:opacity-70" disabled={sending} name="channel" type="submit" value="whatsapp">Enviar pelo WhatsApp <MessageCircle aria-hidden size={17} /></button>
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
    </div>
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
