import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// O arquivo é TypeScript sem dependências: tira os tipos para testar a ordem de verdade.
const source = readFileSync(new URL("../src/lib/store/cloud-labels.ts", import.meta.url), "utf8")
  .replace(/\(name: string, service: string, price: number \| null\)/, "(name, service, price)").replace(/\(service: string, name: string\)/, "(service, name)");
const { cloudRank, isInternalOffer, MICROSOFT_SERVICE } = await import(`data:text/javascript,${encodeURIComponent(source)}`);

test("planos mais procurados abrem a loja de nuvem; sem preço e ONG ficam no fim", () => {
  const list = [["BitTitan MigrationWiz", "inhouse-products", 380], ["OneDrive Extra Storage 500GB", MICROSOFT_SERVICE, null], ["Microsoft 365 Business Standard (Non-Profit Pricing)", MICROSOFT_SERVICE, 20], ["Microsoft 365 E3", MICROSOFT_SERVICE, 300], ["Microsoft 365 Business Standard", MICROSOFT_SERVICE, 90], ["Microsoft 365 Business Basic", MICROSOFT_SERVICE, 40]];
  assert.deepEqual(list.sort((a, b) => cloudRank(...a) - cloudRank(...b)).map(([name]) => name), ["Microsoft 365 Business Basic", "Microsoft 365 Business Standard", "Microsoft 365 E3", "BitTitan MigrationWiz", "OneDrive Extra Storage 500GB", "Microsoft 365 Business Standard (Non-Profit Pricing)"]);
});

test("ofertas internas da Ingram ficam fora da vitrine", () => {
  assert.ok(isInternalOffer("Ingram IaaS Managed Services", "IaaS Managed Service - Premium"));
  assert.ok(isInternalOffer("Dropbox Special Deal", "Dropbox"));
  assert.ok(!isInternalOffer("NCE Microsoft Azure", "Azure plan"));
});
