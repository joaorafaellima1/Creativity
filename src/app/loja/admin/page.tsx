import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck } from "lucide-react";
import { priceBRL } from "@/lib/format";
import { isAdmin } from "@/lib/store/admin";
import { getCatalog } from "@/lib/store/catalog";
import { findSavedProduct } from "@/lib/store/last-catalog";
import { loadOverview } from "@/lib/store/load-overview";
import type { Pending, Period } from "@/lib/store/overview";
import { dataDir } from "@/lib/store/storage";
import { sellerName } from "@/lib/whatsapp/seller";
import { sellerEnabled } from "@/lib/whatsapp/service";

export const dynamic = "force-dynamic";

const dateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
const kindLabel: Record<Pending["kind"], string> = { conversa: "WhatsApp", orcamento: "Orçamento", contato: "Contato" };
const card = "rounded-lg border border-line bg-white";

export default async function AdminHomePage() {
  if (!(await isAdmin())) return null;
  const data = await loadOverview();
  const { pending, sales, open } = data;
  const products = await Promise.all(data.topProducts.map(async (item) => ({ ...item, name: (await findSavedProduct(dataDir(), item.sku))?.name ?? item.sku })));
  const rows: [string, keyof Period, string | undefined][] = [
    ["Visitas ao site", "visits", undefined],
    [`Conversas da ${sellerName}`, "chats", "/loja/admin/whatsapp"],
    ["Contatos pelo site", "contacts", "/loja/admin/contatos"],
    ["Orçamentos", "quotes", "/loja/admin/orcamentos"],
  ];
  const periods = [["Hoje", data.today], ["7 dias", data.week], ["30 dias", data.month]] as const;

  return (
    <div className="space-y-8">
      <section aria-labelledby="pendente">
        <h1 className="text-2xl font-semibold text-ink" id="pendente">{pending.length ? `Precisa de você (${pending.length})` : "Precisa de você"}</h1>
        {!pending.length ? (
          <p className={`mt-4 flex items-center gap-2 p-4 text-ink ${card}`}><CircleCheck aria-hidden className="shrink-0 text-emerald-700" size={20} /> Nada esperando você agora.</p>
        ) : (
          <ul className={`mt-4 divide-y divide-line ${card}`}>
            {pending.slice(0, 10).map((item) => (
              <li key={`${item.kind}-${item.href}-${item.at}`}>
                <Link className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-blue-50/40" href={item.href}>
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{item.title}</span>
                    <span className="mt-0.5 line-clamp-2 text-sm text-neutral-700">{item.detail}</span>
                    <span className="mt-0.5 block text-xs text-neutral-700">{kindLabel[item.kind]}, {dateTime(item.at)}</span>
                  </span>
                  <ArrowRight aria-hidden className="shrink-0 text-blue-700" size={18} />
                </Link>
              </li>
            ))}
            {pending.length > 10 && <li className="px-4 py-3 text-sm text-neutral-700">Mais {pending.length - 10} nas páginas de WhatsApp, Orçamentos e Contatos.</li>}
          </ul>
        )}
      </section>

      <section aria-labelledby="vendas">
        <h2 className="text-xl font-semibold text-ink" id="vendas">Vendas da loja neste mês</h2>
        <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className={`p-4 ${card}`}><dt className="text-sm text-neutral-700">Vendido</dt><dd className="mt-1 text-2xl font-semibold text-ink">{priceBRL(sales.total)}</dd><dd className="mt-1 text-sm text-neutral-700">{sales.count} {sales.count === 1 ? "orçamento fechado" : "orçamentos fechados"}</dd></div>
          <div className={`p-4 ${card}`}><dt className="text-sm text-neutral-700">Receita própria (estimada)</dt><dd className="mt-1 text-2xl font-semibold text-ink">{priceBRL(sales.own)}</dd><dd className="mt-1 text-sm text-neutral-700">{sales.withoutCost ? `Falta o custo de ${sales.withoutCost} ${sales.withoutCost === 1 ? "venda" : "vendas"}` : "Venda menos o custo da Ingram"}</dd></div>
          <div className={`p-4 ${card}`}><dt className="text-sm text-neutral-700">Em aberto</dt><dd className="mt-1 text-2xl font-semibold text-ink">{priceBRL(open.total)}</dd><dd className="mt-1 text-sm text-neutral-700">{open.count} {open.count === 1 ? "orçamento" : "orçamentos"}</dd></div>
        </dl>
      </section>

      <section aria-labelledby="movimento">
        <h2 className="text-xl font-semibold text-ink" id="movimento">Movimento</h2>
        <div className={`mt-4 overflow-hidden ${card}`}>
          <table className="w-full text-left text-sm">
            <thead className="bg-mist text-ink"><tr><td className="px-3 py-2" />{periods.map(([label]) => <th className="px-2 py-2 text-right font-semibold sm:px-4" key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map(([label, key, href]) => (
                <tr key={key}>
                  <th className="px-3 py-3 font-normal text-ink" scope="row">{href ? <Link className="text-blue-700 underline" href={href}>{label}</Link> : label}</th>
                  {periods.map(([name, period]) => <td className="px-2 py-3 text-right text-base font-semibold tabular-nums text-ink sm:px-4" key={name}>{period[key] ?? <span className="text-sm font-normal text-neutral-700">sem dado</span>}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm text-neutral-700">Testes da equipe não entram nos números. {data.visitsSince ? `Visitas contadas desde ${data.visitsSince.split("-").reverse().join("/")}.` : "As visitas começam a ser contadas a partir da publicação desta página."}</p>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="produtos">
          <h2 className="text-xl font-semibold text-ink" id="produtos">Produtos mais vistos em 7 dias</h2>
          {!products.length ? <p className={`mt-4 p-4 text-sm text-neutral-700 ${card}`}>Sem dado ainda.</p> : (
            <ol className={`mt-4 divide-y divide-line text-sm ${card}`}>
              {products.map((product) => <li className="flex items-baseline justify-between gap-3 px-4 py-3" key={product.sku}><Link className="min-w-0 text-blue-700 underline" href={`/loja/produto/${encodeURIComponent(product.sku)}`}>{product.name}</Link><span className="shrink-0 font-semibold text-ink">{product.views} {product.views === 1 ? "vez" : "vezes"}</span></li>)}
            </ol>
          )}
        </section>
        <section aria-labelledby="funcionando">
          <h2 className="text-xl font-semibold text-ink" id="funcionando">Está funcionando?</h2>
          <ul className={`mt-4 divide-y divide-line text-sm ${card}`}>
            <Suspense fallback={<Status name="Produtos da Ingram" text="Conferindo" />}><IngramStatus /></Suspense>
            <Status name={`${sellerName} no WhatsApp`} ok={sellerEnabled()} text={sellerEnabled() ? "Respondendo" : "Desligada"} />
            <li className="flex items-center justify-between gap-3 px-4 py-3"><span className="text-ink">Anúncio no Google</span><a className="text-right font-semibold text-blue-700 underline" href="https://ads.google.com/aw/campaigns" rel="noopener noreferrer" target="_blank">Ver no Google Ads</a></li>
          </ul>
        </section>
      </div>
    </div>
  );
}

function Status({ name, ok, text }: { name: string; ok?: boolean; text: string }) {
  const color = ok === undefined ? "text-neutral-700" : ok ? "text-emerald-800" : "text-red-800";
  return <li className="flex items-center justify-between gap-3 px-4 py-3"><span className="text-ink">{name}</span><span className={`text-right font-semibold ${color}`}>{text}</span></li>;
}

async function IngramStatus() {
  const result = await getCatalog("", 1, "PR").catch(() => undefined);
  if (result?.mode !== "live") return <Status name="Produtos da Ingram" ok={false} text={result ? "Loja sem conexão com a Ingram" : "Não respondeu"} />;
  const ok = !result.error && !result.stale;
  return <Status name="Produtos da Ingram" ok={ok} text={ok ? "Preço e estoque no ar" : "Ingram não respondeu agora"} />;
}
