import assert from "node:assert/strict";
import test from "node:test";
import { cleanDomainPrefix, customerPayload, missingForCloudOrder, orderPayload, parseCloudSku, splitName } from "../src/lib/store/cloud-order.mjs";

const quote = {
  number: "CR-20261229-001",
  customer: { company: "Empresa Teste Ltda", cnpj: "23.078.241/0001-59", email: "ana@empresa.com.br" },
  cloud: {
    tenant: "new", domainPrefix: "empresateste", street: "Rua A, 100", city: "Londrina", state: "PR", postalCode: "86000000",
    signer: { firstName: "Ana", lastName: "Souza", email: "ana@empresa.com.br", phone: "(43) 99999-0000" }, mcaAcceptedAt: "2026-12-29T12:00:00.000Z",
  },
};
const line = { sku: "nuvem-CFQ7TTC0LFLX:0001-1y-1m", name: "Microsoft 365 E3", mpn: "CFQ7TTC0LFLX:0001", quantity: 5, found: true, microsoft: true, billingPeriod: { type: "month", duration: 1 }, subscriptionPeriod: { type: "year", duration: 1 } };

test("lê código, prazo e cobrança do item de nuvem", () => {
  assert.deepEqual(parseCloudSku("nuvem-CFQ7TTC0LFLX:0001-1y-1m"), { mpn: "CFQ7TTC0LFLX:0001", subscriptionPeriod: { type: "year", duration: 1 }, billingPeriod: { type: "month", duration: 1 } });
  assert.deepEqual(parseCloudSku("nuvem-ABC-123"), { mpn: "ABC-123" });
  assert.deepEqual(splitName("Ana Maria Souza"), { firstName: "Ana", lastName: "Maria Souza" });
  assert.equal(cleanDomainPrefix("Minha-Empresa.onmicrosoft.com"), "minhaempresa");
});

test("pedido completo não tem pendência e leva os parâmetros da Microsoft", () => {
  assert.deepEqual(missingForCloudOrder(quote, [line]), []);
  const order = orderPayload(quote, [line], "CUS-1");
  assert.equal(order.customerId, "CUS-1");
  assert.equal(order.poNumber, quote.number);
  const params = Object.fromEntries(order.products[0].parameters.filter((p) => "value" in p).map((p) => [p.name, p.value]));
  assert.equal(params.microsoft_domain, "empresateste");
  assert.equal(params.mca_acceptance, "yes");
  assert.equal(params.agreement_date, "2026-12-29");
  assert.equal(params.effective_phonenumber, "43999990000");
  assert.equal(customerPayload(quote).taxRegId, "23078241000159");
});

test("aponta o que falta", () => {
  const missing = missingForCloudOrder({ ...quote, cloud: { ...quote.cloud, mcaAcceptedAt: undefined, postalCode: "123" } }, [{ ...line, subscriptionPeriod: undefined }]);
  assert.equal(missing.length, 3);
  assert.match(missingForCloudOrder({ ...quote, cloud: undefined }, [line]).join(" "), /dados de ativação/);
});
