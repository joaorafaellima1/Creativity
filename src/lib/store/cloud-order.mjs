/**
 * Monta os pedidos da Ingram Cloud Marketplace API a partir de um orçamento da loja.
 * Só funções puras (sem rede), em .mjs para serem testadas direto com node --test.
 * Formato conforme o documento "Cloud Marketplace API" da Ingram (POST /customers, POST /orders e /orders/estimate).
 */

const digits = (value) => String(value ?? "").replace(/\D/g, "");

/** "nuvem-MPN-1y-1m" → código e prazos. Códigos antigos ("nuvem-MPN") voltam sem prazo. */
export function parseCloudSku(sku) {
  const rest = String(sku ?? "").replace(/^nuvem-/, "");
  const match = rest.match(/^(.*)-(\d+)([a-z])-(\d+)([a-z])$/);
  const unit = (letter) => ({ y: "year", m: "month", d: "day" })[letter] ?? "month";
  if (!match) return { mpn: rest };
  return {
    mpn: match[1],
    subscriptionPeriod: { type: unit(match[3]), duration: Number(match[2]) },
    billingPeriod: { type: unit(match[5]), duration: Number(match[4]) },
  };
}

export function splitName(full) {
  const parts = String(full ?? "").trim().split(/\s+/).filter(Boolean);
  return { firstName: parts[0] ?? "", lastName: parts.slice(1).join(" ") || parts[0] || "" };
}

/** O que ainda falta para o pedido ir à Ingram. Lista vazia = pronto. */
export function missingForCloudOrder(quote, lines) {
  const cloud = quote.cloud;
  const missing = [];
  if (!lines.length) missing.push("O orçamento não tem assinaturas de nuvem.");
  for (const line of lines) {
    if (!line.found) missing.push(`${line.name}: o item não está mais no catálogo da Ingram.`);
    else if (!line.subscriptionPeriod) missing.push(`${line.name}: o pedido é antigo e não diz o prazo da assinatura.`);
    if (line.minimumQuantity && line.quantity < line.minimumQuantity) missing.push(`${line.name}: a Ingram exige no mínimo ${line.minimumQuantity} licenças.`);
    if (line.maximumQuantity && line.quantity > line.maximumQuantity) missing.push(`${line.name}: a Ingram aceita no máximo ${line.maximumQuantity} licenças.`);
  }
  if (!cloud) return [...missing, "Faltam os dados de ativação (endereço, responsável e conta Microsoft). O orçamento foi feito antes deste formulário."];
  if (!cloud.street || !cloud.city || !cloud.state || digits(cloud.postalCode).length !== 8) missing.push("Endereço completo do cliente (rua, cidade, UF e CEP).");
  if (!cloud.signer?.email || !cloud.signer?.firstName) missing.push("Nome e e-mail de quem aceita o contrato.");
  if (!digits(cloud.signer?.phone)) missing.push("Telefone de quem aceita o contrato.");
  if (lines.some((line) => line.microsoft)) {
    if (cloud.tenant === "existing" ? !cloud.msAccountId : !cloud.domainPrefix) missing.push(cloud.tenant === "existing" ? "Domínio ou ID da conta Microsoft atual do cliente." : "Nome do domínio .onmicrosoft.com para a conta nova.");
    if (!cloud.mcaAcceptedAt) missing.push("Aceite do Contrato de Cliente da Microsoft.");
  }
  return missing;
}

/** Corpo do POST /customers. */
export function customerPayload(quote) {
  const cloud = quote.cloud ?? {};
  const signer = cloud.signer ?? {};
  const contact = (type) => ({ type, firstName: signer.firstName, lastName: signer.lastName, email: signer.email, phoneNumber: digits(signer.phone) });
  return {
    name: quote.customer.company,
    externalId: digits(quote.customer.cnpj),
    taxRegId: digits(quote.customer.cnpj),
    address: { streetAddress: cloud.street, addressExtension: cloud.district || undefined, postalCode: digits(cloud.postalCode), city: cloud.city, state: cloud.state, countryCode: "BR" },
    contactPersons: [contact("admin"), contact("technical"), contact("billing")],
    language: "pt",
  };
}

/** Parâmetros exigidos pela Microsoft (NCE) em cada licença. */
export function microsoftParameters(quote) {
  const cloud = quote.cloud ?? {};
  const signer = cloud.signer ?? {};
  const value = (name, text) => ({ name, value: String(text ?? "") });
  const tenant = cloud.tenant === "existing"
    ? [value("tenant_preference", "existing"), value("msAccountId", cloud.msAccountId)]
    : [value("tenant_preference", "new"), value("microsoft_domain", cloud.domainPrefix)];
  return [
    ...tenant,
    value("mca_acceptance", cloud.mcaAcceptedAt ? "yes" : "no"),
    value("agreement_date", (cloud.mcaAcceptedAt ?? "").slice(0, 10)),
    value("first_name_agreement", signer.firstName),
    value("last_name_agreement", signer.lastName),
    value("email_address_agreement", signer.email),
    value("effective_address", cloud.street),
    value("effective_city", cloud.city),
    value("effective_state", cloud.state),
    value("effective_postal_code", digits(cloud.postalCode)),
    value("effective_country", "BR"),
    value("effective_phonenumber", digits(signer.phone)),
    value("customer_company_name", quote.customer.company),
    value("customer_email", signer.email || quote.customer.email),
    { name: "partner_on_record_attestation_accepted", structured_value: { attestation_accepted: true } },
  ];
}

/** Corpo do POST /orders (e do /orders/estimate). */
export function orderPayload(quote, lines, customerId) {
  const parameters = microsoftParameters(quote);
  return {
    type: "sales",
    customerId,
    poNumber: quote.number,
    products: lines.map((line) => ({
      mpn: line.mpn,
      quantity: line.quantity,
      billingPeriod: line.billingPeriod,
      subscriptionPeriod: line.subscriptionPeriod,
      ...(line.microsoft ? { parameters } : {}),
    })),
  };
}

/** Prefixo de domínio aceito pela Microsoft: letras e números, até 27 caracteres. */
export function cleanDomainPrefix(value) {
  return String(value ?? "").toLowerCase().replace(/\.onmicrosoft\.com$/, "").replace(/[^a-z0-9]/g, "").slice(0, 27);
}
