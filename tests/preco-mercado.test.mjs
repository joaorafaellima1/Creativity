import assert from "node:assert/strict";
import test from "node:test";
import { freshMarketPrice, marketSalePrice, markupFor } from "../src/lib/store/pricing.mjs";
import { categoryMargins } from "../src/data/store-margins.ts";

const cost = { customerPrice: 100 };

test("mantém o preço normal quando já está igual ou abaixo do mercado", () => {
  assert.equal(marketSalePrice(cost, 30, 150), 130);
  assert.equal(marketSalePrice(cost, 30, 130), 130);
  assert.equal(marketSalePrice(cost, 30, null), 130);
});

test("desce até o mercado sem passar de metade da margem", () => {
  assert.equal(marketSalePrice(cost, 30, 120), 120);
  assert.equal(marketSalePrice(cost, 30, 115), 115);
});

test("não cede margem quando nem a mínima alcança o mercado", () => {
  assert.equal(marketSalePrice(cost, 30, 114.99), 130);
  assert.equal(marketSalePrice(cost, 30, 90), 130);
});

test("respeita o MAP e o produto sem custo", () => {
  assert.equal(marketSalePrice({ customerPrice: 100, mapPrice: 125 }, 30, 120), 130);
  assert.equal(marketSalePrice({ customerPrice: null }, 30, 120), null);
});

test("preço de mercado vence depois de 21 dias", () => {
  const entry = { price: 120, checkedAt: "2026-12-29" };
  assert.equal(freshMarketPrice(entry, Date.parse("2027-01-10T12:00:00Z")), 120);
  assert.equal(freshMarketPrice(entry, Date.parse("2027-01-20T12:00:00Z")), null);
  assert.equal(freshMarketPrice(undefined), null);
});

test("switches, headsets e SSD usam a margem aprovada para eles", () => {
  assert.equal(markupFor("Dispositivo de Rede Switches e Hubs", categoryMargins, 20), 22);
  assert.equal(markupFor("Acessórios Acessórios para Telefonia, Áudio e Vídeo", categoryMargins, 20), 30);
  assert.equal(markupFor("Dispositivo de Armazenamento Solid State Disks", categoryMargins, 20), 15);
  assert.equal(markupFor("Acessórios Acessórios para Celular", categoryMargins, 20), 40);
});
