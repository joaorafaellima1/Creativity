import test from "node:test";
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

test("toda página do painel confere o login antes de ler dados", () => {
  // Cada página confere o login por conta própria, além do layout.
  const pages = globSync("src/app/loja/admin/**/page.tsx", { cwd: fileURLToPath(new URL("..", import.meta.url)) });
  assert.ok(pages.length >= 6);
  for (const page of pages) {
    const body = readFileSync(new URL(`../${page}`, import.meta.url), "utf8").split("export default async function")[1];
    assert.match(body, /^[^\n]*\{\n(?:\s*\/\/[^\n]*\n)*\s*if \(!\(await isAdmin\(\)\)\) return null;/, page);
  }
});
