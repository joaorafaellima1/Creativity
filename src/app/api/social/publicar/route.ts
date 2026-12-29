import { NextResponse } from "next/server";
import { runSocial, socialStatus } from "@/lib/social/service";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Situação da fila, sem dado de cliente nem chave. */
export async function GET() {
  return NextResponse.json(await socialStatus());
}

/**
 * Publica no Instagram o que está na fila para hoje, chamado pela tarefa agendada da Hostinger.
 * Não precisa de senha: só publica a fila aprovada em src/data/social-queue.ts, no dia certo e uma vez cada.
 */
export async function POST() {
  try {
    const results = await runSocial();
    return NextResponse.json(results ? { status: "ok", results } : { status: "desligado" });
  } catch (error) {
    console.error("[instagram] erro:", error instanceof Error ? error.message.slice(0, 100) : "erro");
    return NextResponse.json({ status: "falhou" });
  }
}
