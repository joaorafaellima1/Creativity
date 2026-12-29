import assert from "node:assert/strict";
import test from "node:test";
import { groupGameProducts, isGameProduct } from "../src/lib/store/games.mjs";

test("separa os itens de games em grupos e descarta o que não é de jogos", () => {
  const groups = groupGameProducts([
    [{ sku: "A1", name: "Controle Power a com Fio Preto para Xbox XS" }, { sku: "B2", name: "Mnt Gamer Philips Evnia 27 200HZ" }],
    [{ sku: "a1", name: "Controle Power a com Fio Preto para Xbox XS" }, { sku: "Z9", name: "Controle Power a com fio preto para Xbox XS." }, { sku: "C3", name: "Switch Ubiquiti Unifi USW-48-POE" }, { sku: "D4", name: "Nobreak SMS Gamer 1500BI" }, { sku: "E5", name: "Headset Power a Lucidsound LS10" }],
  ]);
  assert.deepEqual(groups.map((group) => [group.id, group.products.map((product) => product.sku)]), [["consoles", ["A1"]], ["monitores", ["B2"]], ["perifericos", ["E5"]], ["outros", ["D4"]]]);
  assert.equal(isGameProduct({ name: "Notebook V15 G5 I7" }), false);
});
