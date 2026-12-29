import assert from "node:assert/strict";
import test from "node:test";
import { prettyBrand, prettyName, productBrand } from "../src/lib/store/text.mjs";

test("nome do produto recupera acentos e a marca PowerA", () => {
  assert.equal(prettyName("CONTROLE POWER A COM FIO AVANADO RAIO PARA XBOX XS"), "Controle PowerA com Fio Avançado Raio para Xbox XS");
  assert.equal(prettyName("CASE DE PROTEO POWER A PARA NINTENDO SWITCH 2 - KYRBY"), "Case de Proteção PowerA para Nintendo Switch 2 - Kirby");
  assert.equal(prettyName("BOLSA DE TRANSPORTE POWER A PAR NINTENDO SWITCH 2"), "Bolsa de Transporte PowerA para Nintendo Switch 2");
  assert.equal(prettyName("CABO PAR TRANCADO"), "Cabo Par Trancado");
  assert.equal(prettyName("IMPRESSORA TERMICA USB"), "Impressora Térmica USB");
});

test("marca sai sem os nomes de cadastro da Ingram", () => {
  for (const [raw, clean] of [["EPSON MAT PRINTER RJ", "Epson"], ["HP INC.", "HP"], ["HP SUP UK TINTA PARA", "HP"], ["HPE HIT VOLUME SERVE", "HPE"], ["HEWLETT PACKARD", "HP"], ["ACCO BRANDS BR", "Acco Brands"], ["LENOVO PCS", "Lenovo"], ["DELL CLIENT", "Dell"], ["TP-LINK", "TP-LINK"]]) assert.equal(productBrand(raw), clean);
  // No filtro, os cadastros continuam separados para nenhum produto sumir.
  assert.notEqual(prettyBrand("HP SUP UK TINTA PARA"), prettyBrand("HP INC."));
});
