import { cloudErrorText, cloudOrderDraft, cloudOrdersEnabled } from "@/lib/store/cloud-orders";
import type { QuoteRecord } from "@/lib/store/storage";
import { checkCloudOrder, refreshCloudOrder, sendCloudOrder } from "../../actions";

const period = (value?: { type: string; duration: number }) =>
  !value ? "?" : value.type.startsWith("year") ? (value.duration === 1 ? "1 ano" : `${value.duration} anos`) : value.duration === 1 ? "1 mês" : `${value.duration} meses`;
const when = (iso?: string) => (iso ? new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "");

/** Pedido das assinaturas de nuvem na Ingram Cloud, montado a partir do orçamento. */
export async function CloudOrderPanel({ quote }: { quote: QuoteRecord }) {
  let draft: Awaited<ReturnType<typeof cloudOrderDraft>>;
  try {
    draft = await cloudOrderDraft(quote);
  } catch (error) {
    return <section className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">Não foi possível montar o pedido de nuvem: {cloudErrorText(error)}</section>;
  }
  if (!draft.configured) return null;
  const state = quote.cloudOrder;
  const enabled = cloudOrdersEnabled();
  const ready = !draft.missing.length;

  return (
    <section className="mt-6 rounded-lg border border-line bg-white p-4 text-sm leading-6" aria-labelledby="cloud-order">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-ink" id="cloud-order">Pedido na Ingram Cloud</h2>
        <p className="text-neutral-700">{state?.orderId ? `Pedido ${state.orderId} · ${state.orderStatus ?? "sem situação"}` : ready ? "Pronto para enviar" : "Faltam dados"}</p>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[680px] text-left">
          <thead className="bg-mist"><tr>{["Assinatura", "Código", "Prazo", "Cobrança", "Qtd.", "Custo Ingram por licença"].map((head) => <th className="px-3 py-2 font-semibold text-ink" key={head}>{head}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {draft.lines.map((line) => (
              <tr key={line.sku}>
                <td className="px-3 py-2">{line.name}{line.microsoft ? <span className="ml-2 rounded bg-blue-50 px-1.5 text-xs text-blue-800">Microsoft</span> : null}{!line.found ? <span className="ml-2 rounded bg-red-50 px-1.5 text-xs text-red-800">fora do catálogo</span> : null}</td>
                <td className="px-3 py-2">{line.mpn}</td>
                <td className="px-3 py-2">{period(line.subscriptionPeriod)}</td>
                <td className="px-3 py-2">a cada {period(line.billingPeriod)}</td>
                <td className="px-3 py-2">{line.quantity}{line.minimumQuantity && line.minimumQuantity > 1 ? <span className="block text-xs text-neutral-600">mín. {line.minimumQuantity}</span> : null}</td>
                <td className="px-3 py-2">{line.cost ? `${line.cost.currency} ${line.cost.amount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {draft.missing.length > 0 && (
        <div className="mt-3 rounded-md bg-amber-50 p-3 text-amber-950">
          <p className="font-semibold">Antes de enviar, falta:</p>
          <ul className="mt-1 list-disc pl-5">{draft.missing.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      )}

      {quote.cloud && (
        <p className="mt-3 text-neutral-700">
          {quote.cloud.street}{quote.cloud.district ? `, ${quote.cloud.district}` : ""} · {quote.cloud.city}/{quote.cloud.state} · CEP {quote.cloud.postalCode}<br />
          Conta Microsoft: {quote.cloud.tenant === "existing" ? `atual (${quote.cloud.msAccountId ?? "?"})` : `nova (${quote.cloud.domainPrefix ?? "?"}.onmicrosoft.com)`}
          {quote.cloud.mcaAcceptedAt ? ` · contrato da Microsoft aceito em ${when(quote.cloud.mcaAcceptedAt)}` : ""}
        </p>
      )}

      {state && (
        <p className="mt-3 text-neutral-700">
          {state.customerId ? `Cliente na Ingram: ${state.customerId}${state.customerStatus ? ` (${state.customerStatus})` : ""}. ` : ""}
          {state.estimate ? `Estimativa da Ingram: ${state.estimate.currency} ${state.estimate.total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} (${when(state.estimate.at)}). ` : ""}
          {state.checkedAt ? `Conferido em ${when(state.checkedAt)}.` : ""}
        </p>
      )}
      {state?.lastError && <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-red-900">Último erro: {state.lastError}</p>}

      <div className="mt-4 flex flex-wrap items-start gap-3">
        <form action={checkCloudOrder}>
          <input name="id" type="hidden" value={quote.id} />
          <button className="site-button site-button-outline-dark cursor-pointer" type="submit">Conferir na Ingram</button>
        </form>
        {state?.orderId ? (
          <form action={refreshCloudOrder}>
            <input name="id" type="hidden" value={quote.id} />
            <button className="site-button cursor-pointer" type="submit">Atualizar situação</button>
          </form>
        ) : (
          <form action={sendCloudOrder} className="grid gap-2">
            <input name="id" type="hidden" value={quote.id} />
            <label className="flex items-start gap-2"><input className="mt-1 size-4 accent-blue-700" disabled={!enabled || !ready} name="confirm" required type="checkbox" value="sim" /> O cliente aprovou o orçamento e o pedido pode ser feito.</label>
            <button className="site-button cursor-pointer disabled:cursor-not-allowed disabled:opacity-60" disabled={!enabled || !ready} type="submit">Enviar pedido à Ingram</button>
            {!enabled && <span className="text-xs text-neutral-600">Envio desligado. Para ligar, cadastre STORE_CLOUD_ORDERS=on na Hostinger.</span>}
          </form>
        )}
      </div>

      <details className="mt-4">
        <summary className="cursor-pointer font-semibold text-blue-700">Ver o que será enviado à Ingram</summary>
        <p className="mt-2 text-xs text-neutral-600">1. Cadastro do cliente (só se ele ainda não existir)</p>
        <pre className="mt-1 max-h-72 overflow-auto rounded bg-mist p-3 text-xs">{JSON.stringify(draft.customer, null, 2)}</pre>
        <p className="mt-2 text-xs text-neutral-600">2. Pedido</p>
        <pre className="mt-1 max-h-72 overflow-auto rounded bg-mist p-3 text-xs">{JSON.stringify(draft.order, null, 2)}</pre>
      </details>

      {state?.log.length ? (
        <details className="mt-3">
          <summary className="cursor-pointer font-semibold text-blue-700">Histórico</summary>
          <ul className="mt-2 grid gap-1">{[...state.log].reverse().map((entry) => <li key={entry.at + entry.text}><span className="text-neutral-600">{when(entry.at)}</span> · {entry.text}</li>)}</ul>
        </details>
      ) : null}
    </section>
  );
}
