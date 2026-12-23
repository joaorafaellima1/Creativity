import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("rotas comerciais obrigatórias existem", () => {
  ["src/app/page.tsx", "src/app/solucoes/page.tsx", "src/app/segmentos/page.tsx", "src/app/metodologia/page.tsx", "src/app/cases/page.tsx", "src/app/diagnostico/page.tsx", "src/app/calculadora/page.tsx", "src/app/conteudos/page.tsx", "src/app/sobre/page.tsx", "src/app/contato/page.tsx", "src/app/politica-de-cookies/page.tsx", "src/app/not-found.tsx"].forEach((path) => assert.equal(existsSync(new URL(`../${path}`, import.meta.url)), true, path));
});

test("portfólio inclui todas as frentes principais", () => {
  const portfolio = read("src/data/portfolio.ts");
  ["business-intelligence", "engenharia-de-dados", "inteligencia-artificial", "microsoft-365", "microsoft-azure", "seguranca-backup", "infraestrutura-corporativa", "desenvolvimento-sistemas", "automacao-integracoes", "consultoria-suporte"].forEach((slug) => assert.match(portfolio, new RegExp(`slug: "${slug}"`)));
});

test("formulário tem consentimento e honeypot", () => {
  const form = read("src/components/forms/ContactForm.tsx");
  assert.match(form, /name="consent"/);
  assert.match(form, /name="website"/);
  assert.match(form, /NEXT_PUBLIC_CONTACT_FORM_ENDPOINT/);
});

test("casos publicados são identificados como demonstrativos", () => {
  const cases = read("src/app/cases/page.tsx");
  assert.match(cases, /Cenário demonstrativo/);
  assert.match(cases, /situações e dados fictícios/);
});

test("redirecionamentos não escondem as rotas dinâmicas", () => {
  const config = read("next.config.ts");
  assert.doesNotMatch(config, /source:\s*["']\/solucoes\/:path\*/);
  assert.doesNotMatch(config, /source:\s*["']\/segmentos\/:path\*/);
});


test("artigos em rascunho ficam fora do site", () => {
  const articles = read("src/data/articles.ts");
  assert.match(articles, /publishedArticles = articles\.filter\(\(article\) => article\.status === "Publicado"\)/);
  assert.match(read("src/app/conteudos/page.tsx"), /publishedArticles/);
  assert.doesNotMatch(read("src/app/conteudos/[slug]/page.tsx"), /article\.status/);
});

test("formulário exige e-mail e oferece envio por e-mail", () => {
  const form = read("src/components/forms/ContactForm.tsx");
  assert.match(form, /name="email" type="email"[^>]*required \/>/);
  assert.match(form, /value="email"/);
});

test("logo não usa o subtítulo Data Analytics", () => {
  const logo = read("src/components/layout/Logo.tsx");
  assert.doesNotMatch(logo, /Data Analytics/);
  assert.match(logo, /sem-tagline/);
});

test("GA4 mede WhatsApp, e-mail e diagnóstico", () => {
  const analytics = read("src/components/analytics/Analytics.tsx");
  assert.match(analytics, /"whatsapp_click"/);
  assert.match(analytics, /"email_click"/);
  assert.match(read("src/components/forms/ContactForm.tsx"), /"contact_form_email"/);
  const diagnostic = read("src/components/forms/MaturityDiagnostic.tsx");
  assert.match(diagnostic, /"diagnostic_start"/);
  assert.match(diagnostic, /"diagnostic_complete"/);
  assert.match(read("src/config/company.ts"), /googleAnalyticsId: "(?:G-[A-Z0-9]+)?"/);
});

test("loja aplica margem, respeita o MAP e esconde o custo", async () => {
  const { salePrice, parseMarkup, stockLabel } = await import("../src/lib/store/pricing.mjs");
  assert.equal(salePrice({ customerPrice: 100 }, 20), 120);
  assert.equal(salePrice({ customerPrice: 100, mapPrice: 150 }, 20), 150);
  assert.equal(salePrice({ customerPrice: 0 }, 20), null);
  assert.equal(salePrice({}, 20), null);
  assert.equal(parseMarkup("15,5"), 15.5);
  assert.equal(parseMarkup("abc"), 20);
  assert.equal(parseMarkup(undefined), 20);
  assert.equal(parseMarkup(" "), 20);
  assert.equal(parseMarkup("0"), 0);
  assert.equal(stockLabel({ available: true, totalAvailability: 50 }).status, "disponivel");
  assert.equal(stockLabel({ available: false, totalAvailability: 0 }).status, "consulta");
  const page = read("src/app/loja/(catalogo)/page.tsx");
  assert.doesNotMatch(page, /customerPrice/);
  assert.doesNotMatch(read("src/components/store/QuoteRequest.tsx"), /INGRAM_/);
  assert.match(read("src/lib/store/ingram.ts"), /process\.env\.INGRAM_CLIENT_SECRET/);
});

test("orçamento da loja exige CNPJ válido", async () => {
  const { isValidCnpj, formatCnpj, normalizeState } = await import("../src/lib/store/cnpj.mjs");
  assert.equal(isValidCnpj("23.078.241/0001-59"), true);
  assert.equal(isValidCnpj("23078241000159"), true);
  assert.equal(isValidCnpj("23.078.241/0001-58"), false);
  assert.equal(isValidCnpj("11.111.111/1111-11"), false);
  assert.equal(formatCnpj("23078241000159"), "23.078.241/0001-59");
  assert.equal(normalizeState("sp"), "SP");
  assert.equal(normalizeState("XX"), "PR");
  assert.match(read("src/components/store/QuoteRequest.tsx"), /isValidCnpj/);
  assert.match(read("src/lib/store/ingram.ts"), /shiptostatebrazil/);
});

test("margem por categoria usa a primeira regra e cai no padrão", async () => {
  const { markupFor } = await import("../src/lib/store/pricing.mjs");
  const rules = [{ terms: ["notebook"], percent: 12 }, { terms: ["monitor"], percent: 18 }];
  assert.equal(markupFor("Notebook e Tablet", rules, 20), 12);
  assert.equal(markupFor("TV, Monitor e Monitor Touch Monitor para Computador", rules, 20), 18);
  assert.equal(markupFor("Impressora", rules, 20), 20);
  assert.equal(markupFor(undefined, rules, 20), 20);
});

test("loja: item vendável, previsão de reposição e estoque por centro de distribuição", async () => {
  const { purchasable, earliestEta, warehouseStock } = await import("../src/lib/store/pricing.mjs");
  assert.equal(purchasable({ discontinued: "False", authorizedToPurchase: "True" }, { productAuthorized: true }), true);
  assert.equal(purchasable({}, undefined), true);
  assert.equal(purchasable({ discontinued: "True" }), false);
  assert.equal(purchasable({ authorizedToPurchase: "false" }), false);
  assert.equal(purchasable({}, { productAuthorized: false }), false);
  const future = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
  const later = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10);
  assert.equal(earliestEta([{ quantityBackorderedEta: later }, { quantityBackorderedEta: `${future}T00:00:00` }, { quantityBackorderedEta: "2000-01-01" }]), future);
  assert.equal(earliestEta([]), null);
  assert.deepEqual(warehouseStock([
    { location: "Itapevi SP", quantityAvailable: 3 },
    { location: "Curitiba PR", quantityAvailable: 12 },
    { location: "Vazio", quantityAvailable: 0 },
  ]).map((entry) => entry.location), ["Curitiba PR", "Itapevi SP"]);
});

test("cache da loja sobrevive ao desligamento do servidor e atualiza em segundo plano", async () => {
  const { mkdtemp, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { createDiskCache } = await import("../src/lib/store/disk-cache.mjs");
  const dir = await mkdtemp(`${tmpdir()}/loja-cache-`);
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  try {
    let calls = 0;
    const load = async () => { calls += 1; return { calls }; };
    const options = { freshMs: 60_000, staleMs: 120_000, load };
    const cache = createDiskCache({ dir: () => dir });
    // Pedidos simultâneos fazem uma consulta só.
    assert.deepEqual(await Promise.all([cache.get("a", options), cache.get("a", options)]), [{ calls: 1 }, { calls: 1 }]);
    // Um processo novo (memória vazia) lê do disco.
    const restarted = createDiskCache({ dir: () => dir });
    assert.deepEqual(await restarted.get("a", options), { calls: 1 });
    // Vencido, mas ainda aproveitável: devolve o antigo e atualiza.
    await wait(5);
    assert.deepEqual(await restarted.get("a", { ...options, freshMs: 1 }), { calls: 1 });
    await wait(50);
    assert.deepEqual(await restarted.get("a", options), { calls: 2 });
    // Passou do prazo: espera o valor novo.
    await wait(5);
    assert.deepEqual(await restarted.get("a", { ...options, freshMs: 1, staleMs: 1 }), { calls: 3 });
    // Erro e resultado vazio não são guardados.
    await assert.rejects(cache.get("b", { ...options, load: async () => { throw new Error("fora do ar"); } }));
    await cache.get("b", { ...options, load: async () => [], keep: (value) => value.length > 0 });
    assert.deepEqual(await cache.get("b", options), { calls: 4 });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("preço e estoque da loja não ficam em disco", () => {
  const ingram = read("src/lib/store/ingram.ts");
  assert.equal(ingram.match(/catalogStore\.get/g).length, 1);
  assert.match(ingram, /catalogStore\.get\(`busca /);
});
