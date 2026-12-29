/**
 * Prova de vendas da assistente do WhatsApp, com clientes simulados por IA.
 * Também roda no painel, em /loja/admin/whatsapp/prova. Pela linha de comando:
 *   ANTHROPIC_API_KEY=... node scripts/prova-de-vendas.mjs [parte do nome do cenário]
 * Usa a API paga da Anthropic. Não envia WhatsApp nem grava orçamento.
 */
import { writeFile } from "node:fs/promises";
import Anthropic from "@anthropic-ai/sdk";
import { runTrial, scenarios } from "../src/lib/whatsapp/sales-trial.ts";
import { sellerReply } from "../src/lib/whatsapp/seller.ts";

const client = new Anthropic({ timeout: 90_000 });
const names = scenarios.map(({ name }) => name).filter((name) => name.includes(process.argv[2] ?? ""));
const results = [];
await runTrial(names, client, (chat, actions) => sellerReply(chat, actions, { client, model: process.env.WHATSAPP_MODEL }), (result) => {
  results.push(result);
  console.log(`${result.passed ? "PASSOU" : "FALHOU"} ${result.name} nota ${result.nota}${result.prices.length ? ` | valor não aprovado: ${result.prices.join(", ")}` : ""}${result.missingTool ? " | não usou a ferramenta esperada" : ""}${result.falhas.length ? ` | ${result.falhas.join("; ")}` : ""}`);
});
await writeFile("prova-de-vendas.json", JSON.stringify(results, null, 1));
const passed = results.filter((result) => result.passed).length;
console.log(`\n${passed} de ${results.length} cenários passaram. Conversas completas em prova-de-vendas.json`);
process.exitCode = results.length && passed === results.length ? 0 : 1;
