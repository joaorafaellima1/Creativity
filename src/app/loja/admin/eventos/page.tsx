import { isAdmin } from "@/lib/store/admin";
import { listEvents } from "@/lib/store/storage";

export const dynamic = "force-dynamic";

export default async function IngramEventsPage() {
  if (!(await isAdmin())) return null;
  const events = await listEvents();
  return (
    <div>
      <h1 className="text-2xl font-semibold text-ink">Avisos automáticos da Ingram</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-neutral-700">Mudanças de estoque e de status de pedido que a Ingram envia para o site. Cada aviso de estoque atualiza na hora o preço e a disponibilidade do item na loja.</p>
      {!events.length ? (
        <p className="mt-4 rounded-lg border border-dashed border-line bg-white p-6 text-sm text-neutral-700">Nenhum aviso recebido. Para ativar, cadastre no portal de desenvolvedor da Ingram o endereço https://creativity.eti.br/api/loja/webhooks/ingram e a mesma chave secreta da variável INGRAM_WEBHOOK_SECRET.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-white text-sm">
          {events.map((event, index) => (
            <li className="px-4 py-2" key={`${event.eventId}-${index}`}>
              <span className="text-neutral-600">{new Date(event.receivedAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span> · <strong className="text-ink">{event.topic}</strong> · {event.summary}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
