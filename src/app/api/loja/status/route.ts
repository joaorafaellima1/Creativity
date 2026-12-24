import { diagnoseCloud, findRawCloudProducts } from "@/lib/store/cloud";
import { getUsdRate, lastFxError } from "@/lib/store/fx";
import { diagnoseIngram } from "@/lib/store/ingram";

export const dynamic = "force-dynamic";

/**
 * Mostra em que etapa a conexão com a Ingram falha (token, catálogo ou preço). Não devolve credenciais nem preços.
 * Só responde com STORE_STATUS_TOKEN definido e ?token= igual a ele.
 */
export async function GET(request: Request) {
  const expected = process.env.STORE_STATUS_TOKEN?.trim();
  const token = new URL(request.url).searchParams.get("token");
  if (!expected || token !== expected) return new Response("Not found", { status: 404 });
  const cloudSearch = new URL(request.url).searchParams.get("nuvem")?.trim();
  if (cloudSearch) return Response.json(await findRawCloudProducts(cloudSearch.slice(0, 80)), { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  const [ingram, cloud, usd] = await Promise.all([diagnoseIngram(), diagnoseCloud(), getUsdRate()]);
  return Response.json({ ...ingram, cloud, usd, usdError: lastFxError || undefined }, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
