import { diagnoseIngram } from "@/lib/store/ingram";

export const dynamic = "force-dynamic";

/** Mostra em que etapa a conexão com a Ingram falha (token, catálogo ou preço). Não devolve credenciais nem preços. */
export async function GET() {
  const result = await diagnoseIngram();
  return Response.json(result, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
