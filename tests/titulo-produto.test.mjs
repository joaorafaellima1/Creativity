import assert from "node:assert/strict";
import test from "node:test";
import { productTitle } from "../src/lib/store/text.mjs";

test("título do produto junta nome e marca sem repetir", () => {
  assert.equal(productTitle("Notebook ASUS Expertbook B1", "Asus"), "Notebook ASUS Expertbook B1");
  assert.equal(productTitle("Monitor 24 LED", "AOC"), "Monitor 24 LED AOC");
  assert.equal(productTitle("Cabo CHP 2m", "HP"), "Cabo CHP 2m HP");
  assert.equal(productTitle("Cabo 2m"), "Cabo 2m");
});

test("título longo termina em palavra inteira e mantém a marca", () => {
  const title = productTitle("Switch gerenciável 24 portas Gigabit PoE com 4 portas SFP e fonte redundante", "TP-Link");
  assert.ok(title.length <= 70);
  assert.match(title, /^Switch gerenciável 24 portas .*\S TP-Link$/);
  assert.ok("Switch gerenciável 24 portas Gigabit PoE com 4 portas SFP e fonte redundante ".startsWith(`${title.replace(/ TP-Link$/, "")} `));
});
