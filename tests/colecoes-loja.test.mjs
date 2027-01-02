import assert from "node:assert/strict";
import test from "node:test";
import { buyMessage, collectionOf, collectionProducts, findCollection, productSchema, storeCollections } from "../src/lib/store/collections.mjs";

const slugOf = (name) => collectionOf({ name })?.slug;

test("cada produto cai na página de compra certa", () => {
  const cases = {
    "Notebook ASUS Expertbook B1 Core 5 sem OS 8GB 512GB": "notebook-para-empresa",
    "Tablet Galaxy Tab A11 87 64GB EE 4G Cinza": undefined,
    "Monitor AOC 24B30HM2 24 100HZ 1MS LED HDMI": "monitor-para-escritorio",
    "Mon Ssg 27 S3 Essential FHD 120HZ HDMI DP Preto": "monitor-para-escritorio",
    "Switch Ubiquiti Unifi USW-LITE-8-POE Layer 2": "switch-poe-24-portas",
    "Aruba 2930F 24G POE+ 4SFP Swch .": "switch-poe-24-portas",
    "HPE NW CW 2050 24G POE+ 4F 420W .": "switch-poe-24-portas",
    "HPE X362 720W AC POE Pow Supply Hewlett Packard Enterprise": undefined,
    "Controle PowerA para Nintendo Switch": undefined,
    "Impressora Térmica TM-T20X-II SERIAL/USB": "impressora-termica",
    "MINI-IMPRESSORA Térmica de Cupo M 80MM 230MM/S": "impressora-termica",
    "Impressora HP Laser 135w": undefined,
    "Nobreak SMS Lite 600BI 115 .": "nobreak-para-empresa",
    "Access Point Ubiquiti Unifi U6+ .": "access-point-wifi-empresa",
    "HPE NW Ion AP (RW) AP22D Deal 98885257": "access-point-wifi-empresa",
  };
  for (const [name, slug] of Object.entries(cases)) assert.equal(slugOf(name), slug, name);
});

test("a página lista do menor preço para o maior, sem repetir, com sob consulta no fim", () => {
  const products = collectionProducts(findCollection("nobreak-para-empresa"), [
    [{ sku: "A", name: "Nobreak 1", price: null }, { sku: "B", name: "Nobreak 2", price: 900 }, { sku: "X", name: "Bateria", price: 10 }],
    [{ sku: "b", name: "Nobreak 2", price: 900 }, { sku: "C", name: "Nobreak 3", price: 300 }, { sku: "D", name: "Nobreak 4", price: null }],
  ]);
  assert.deepEqual(products.map((product) => product.sku), ["C", "B", "A", "D"]);
});

test("endereços únicos e descrições no tamanho do Google", () => {
  assert.equal(new Set(storeCollections.map((collection) => collection.slug)).size, storeCollections.length);
  for (const { slug, description } of storeCollections) assert.ok(description.length <= 165, `${slug}: ${description.length}`);
});

test("mensagem do WhatsApp leva nome, código e link", () => {
  const text = buyMessage({ sku: "AA13888", vendorPartNumber: "24B30HM2", name: "Monitor AOC" }, "https://x/loja/produto/AA13888");
  assert.match(text, /Monitor AOC \(código AA13888 \/ 24B30HM2\)\.\nhttps:\/\/x\/loja\/produto\/AA13888/);
});

test("dados do Google só têm oferta com preço e estoque", () => {
  const product = { sku: "A", name: "Monitor", brand: "AOC", price: 401.01, upc: "7891234567895", stock: { status: "disponivel" } };
  const schema = productSchema(product, { url: "https://x" });
  assert.equal(schema.offers.price, "401.01");
  assert.equal(schema.gtin, "7891234567895");
  assert.equal(productSchema({ ...product, price: null }, { url: "https://x" }).offers, undefined);
  assert.equal(productSchema({ ...product, stock: { status: "consulta" } }, { url: "https://x" }).offers, undefined);
});
