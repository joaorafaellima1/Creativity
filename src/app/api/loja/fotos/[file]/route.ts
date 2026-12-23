import { readFile } from "node:fs/promises";
import path from "node:path";
import { imageDir } from "@/lib/store/storage";

export const dynamic = "force-dynamic";

const types: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Serve as fotos enviadas pelo painel, guardadas fora da pasta do app. */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = /^[A-Z0-9_-]+-[a-z0-9]+\.(jpg|png|webp)$/.exec(file);
  if (!match) return new Response("Não encontrado", { status: 404 });
  try {
    const bytes = await readFile(path.join(imageDir(), file));
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": types[match[1]], "Cache-Control": "public, max-age=604800, immutable" } });
  } catch {
    return new Response("Não encontrado", { status: 404 });
  }
}
