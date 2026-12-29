import { after, NextResponse } from "next/server";
import { company } from "@/config/company";
import { parseContact } from "@/lib/contact";
import { contactNotice } from "@/lib/notify";
import { createIpLimiter } from "@/lib/rate-limit";
import { addContact } from "@/lib/store/storage";
import { notifyTeam } from "@/lib/whatsapp/service";

export const dynamic = "force-dynamic";

/** 8 contatos a cada 10 minutos por IP. */
const allowed = createIpLimiter(8, 600_000);

export async function POST(request: Request) {
  if (!allowed(request)) return NextResponse.json({ error: "Muitas solicitações. Tente novamente em alguns minutos." }, { status: 429 });
  const result = parseContact(await request.json().catch(() => undefined));
  if (result.kind === "invalid") return NextResponse.json({ error: result.error }, { status: 400 });
  // O robô recebe a mesma resposta de sucesso, mas nada é gravado.
  if (result.kind === "spam") return NextResponse.json({ ok: true });
  try {
    await addContact(result.contact);
  } catch (error) {
    console.error("[contato] falha ao gravar:", (error as NodeJS.ErrnoException).code ?? "erro");
    return NextResponse.json({ error: "Não foi possível registrar o contato agora." }, { status: 500 });
  }
  after(() => notifyTeam(contactNotice(result.contact, `${company.siteUrl}/loja/admin/contatos`)));
  return NextResponse.json({ ok: true });
}
