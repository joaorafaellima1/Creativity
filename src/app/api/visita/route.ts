import { createIpLimiter } from "@/lib/rate-limit";
import { isAdmin } from "@/lib/store/admin";
import { addVisit } from "@/lib/store/storage";

export const dynamic = "force-dynamic";

/** 60 páginas por minuto por IP. */
const allowed = createIpLimiter(60, 60_000);
const robot = /bot|crawl|spider|preview|lighthouse|headless|facebookexternalhit/i;
const done = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (!allowed(request) || (site && site !== "same-origin") || robot.test(request.headers.get("user-agent") ?? "")) return done();
  const text = await request.text();
  if (text.length > 500) return done();
  let body: { path?: unknown; first?: unknown } | null;
  try {
    body = JSON.parse(text);
  } catch {
    return done();
  }
  if (typeof body?.path !== "string" || !body.path.startsWith("/")) return done();
  // Quem está com o painel aberto é da equipe.
  if (await isAdmin()) return done();
  await addVisit({ path: body.path, first: body.first === true }).catch((error) => console.error("[visitas] falha ao gravar:", (error as NodeJS.ErrnoException).code ?? "erro"));
  return done();
}
