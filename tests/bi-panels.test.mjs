import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { branches, buildPanel, panelAreas, periods } from "../src/data/bi-panels.ts";

const segments = ["agronegocio", "industria", "servicos"];
const keys = [...panelAreas.map((area) => area.key), ...segments];
const filters = periods.flatMap((months) => [null, 0, 1, 2].map((branch) => ({ months, branch })));

test("todos os painéis respondem a todos os filtros com valores válidos", () => {
  for (const key of keys) for (const filter of filters) {
    const panel = buildPanel(key, filter);
    const where = `${key} ${JSON.stringify(filter)}`;
    assert.equal(panel.kpis.length, 4, where);
    assert.equal(panel.labels.length, filter.months, where);
    for (const { values } of [...panel.chart.series, ...(panel.chart.targets ? [panel.chart.targets] : [])]) {
      assert.equal(values.length, filter.months, where);
      assert.ok(values.every(Number.isFinite), where);
    }
    assert.ok(panel.bars.rows.every((row) => Number.isFinite(row.value) && row.value >= 0), where);
    assert.ok(panel.table.rows.length > 0, where);
    assert.ok(panel.table.rows.every((row) => row.length === panel.table.columns.length), where);
    assert.doesNotMatch(JSON.stringify(panel), /NaN|Infinity|undefined/, where);
  }
});

test("os números fecham entre filiais e entre áreas", () => {
  const total = (values) => values.reduce((sum, value) => sum + value, 0);
  const sales = (key, branch) => total(buildPanel(key, { months: 12, branch }).chart.series[0].values);
  const all = sales("diretoria", null);
  assert.ok(Math.abs(all - total(branches.map((_, branch) => sales("diretoria", branch)))) < 1e-6);
  assert.ok(Math.abs(all - sales("comercial", null)) < 1e-6);
  const [income, ...rest] = buildPanel("diretoria", { months: 12, branch: null }).bars.rows;
  const profit = rest.pop();
  assert.ok(Math.abs(income.value - total(rest.map((row) => row.value)) - profit.value) < 1e-6);
  const revenueText = buildPanel("diretoria", { months: 12, branch: null }).kpis[0].value;
  assert.equal(buildPanel("financeiro", { months: 12, branch: null }).table.rows[0][2], revenueText);
});

test("painéis são identificados como fictícios", () => {
  const panel = readFileSync(new URL("../src/components/bi/BiPanel.tsx", import.meta.url), "utf8");
  assert.match(panel, /Dados fictícios/);
});
