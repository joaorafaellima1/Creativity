import Link from "next/link";
import { isAdmin } from "@/lib/store/admin";
import { getTrial } from "@/lib/store/storage";
import { scenarios } from "@/lib/whatsapp/sales-trial";
import { sellerName } from "@/lib/whatsapp/seller";
import { startSalesTrial } from "../../actions";

export const dynamic = "force-dynamic";

const dateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
const button = "cursor-pointer rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink hover:border-blue-700 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

export default async function AdminSalesTrialPage() {
  // O layout não protege pedidos diretos ao conteúdo da página; a conferência precisa estar aqui também.
  if (!(await isAdmin())) return null;
  const { pending, results } = await getTrial();
  const ready = Boolean(process.env.ANTHROPIC_API_KEY?.trim());
  const running = pending.length > 0;
  const done = scenarios.flatMap(({ name }) => results[name] ?? []);
  return (
    <div>
      {/* Atualiza a tela e mantém o servidor acordado enquanto a prova roda. */}
      {running && <meta content="15" httpEquiv="refresh" />}
      <Link className="text-sm font-semibold text-blue-700 underline" href="/loja/admin/whatsapp">Todas as conversas</Link>
      <h1 className="mt-3 text-2xl font-semibold text-ink">Prova de vendas</h1>
      <p className="mt-2 max-w-2xl text-neutral-700">{sellerName} conversa com {scenarios.length} clientes simulados e outra IA dá a nota. Nenhum cliente recebe mensagem. Cada prova usa crédito da Anthropic.</p>
      <p className={`mt-4 rounded-md px-4 py-3 text-sm ${ready ? "bg-mist text-ink" : "bg-amber-50 text-amber-900"}`} role="status">
        {!ready ? "Falta a variável ANTHROPIC_API_KEY na Hostinger." : running ? `Rodando. Faltam ${pending.length}. Deixe esta página aberta.` : done.length ? `${done.filter((result) => result.passed).length} de ${scenarios.length} aprovados.` : "Ainda não rodou."}
      </p>
      <form action={startSalesTrial} className="mt-4"><button className={button} disabled={!ready || running} type="submit">Rodar todos</button></form>
      <ul className="mt-6 divide-y divide-line rounded-lg border border-line bg-white">
        {scenarios.map(({ name, title, goal }) => {
          const result = results[name];
          return (
            <li className="p-4" key={name}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-semibold text-ink">{title}</h2>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-semibold ${pending.includes(name) || !result ? "text-neutral-700" : result.passed ? "text-emerald-900" : "text-amber-900"}`}>{pending.includes(name) ? "Rodando" : !result ? "Não testado" : `${result.passed ? "Aprovado" : "Reprovado"}, nota ${result.nota} de 5`}</span>
                  <form action={startSalesTrial}><input name="scenario" type="hidden" value={name} /><button aria-label={`Rodar ${title}`} className={button} disabled={!ready || running} type="submit">Rodar</button></form>
                </div>
              </div>
              <p className="mt-1 text-sm text-neutral-700">{goal}</p>
              {result && (
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer font-semibold text-blue-700">Ver conversa de {dateTime(result.at)}</summary>
                  {(result.falhas.length > 0 || result.prices.length > 0 || result.missingTool) && (
                    <ul className="mt-2 list-disc pl-5 text-amber-900">
                      {result.falhas.map((failure) => <li key={failure}>{failure}</li>)}
                      {result.prices.length > 0 && <li>Valor não aprovado: {result.prices.join(", ")}</li>}
                      {result.missingTool && <li>Não usou a ferramenta esperada.</li>}
                    </ul>
                  )}
                  <ol className="mt-3 grid gap-2">
                    {result.messages.map((message, index) => (
                      <li className={`max-w-[85%] whitespace-pre-line break-words rounded-lg px-3 py-2 text-ink ${message.from === "cliente" ? "bg-mist" : "justify-self-end bg-blue-50"}`} key={index}><span className="block text-xs font-semibold text-neutral-700">{message.from === "cliente" ? "Cliente" : sellerName}</span>{message.text}</li>
                    ))}
                  </ol>
                </details>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
