import { isAdmin } from "@/lib/store/admin";
import { getIngramConfig, getIngramFreightEstimate, IngramError } from "@/lib/store/ingram";

export const dynamic = "force-dynamic";

/** Teste do painel: mostra o que a Ingram responde sobre frete e prazo. Uso: ?sku=&cidade=&uf=&cep=. Não cria pedido. */
export async function GET(request: Request) {
  if (!(await isAdmin())) return new Response("Not found", { status: 404 });
  const query = new URL(request.url).searchParams;
  const read = (name: string, max: number) => query.get(name)?.trim().slice(0, max) ?? "";
  const config = getIngramConfig();
  const sku = read("sku", 40);
  const address = { city: read("cidade", 60), state: read("uf", 2).toUpperCase(), postalCode: read("cep", 9).replace(/\D/g, "") };
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  if (!config || !sku || !address.city || !address.state || address.postalCode.length !== 8) return Response.json({ error: "Informe sku, cidade, uf e cep." }, { status: 400, headers });
  try {
    return Response.json({ ok: true, answer: await getIngramFreightEstimate(config, { sku, quantity: 1 }, address) }, { headers });
  } catch (error) {
    return Response.json(error instanceof IngramError ? { ok: false, status: error.status, detail: error.detail || error.message } : { ok: false, detail: "Sem resposta da Ingram." }, { headers });
  }
}
