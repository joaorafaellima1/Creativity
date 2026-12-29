/** Nomes usados na loja e no navegador para as licenças Microsoft da Ingram Cloud. Sem dependência de servidor. */
export const MICROSOFT_SERVICE = "Microsoft 365 e licenças Microsoft";
// A Ingram coloca as licenças Microsoft NCE no catálogo próprio ("inhouse-products"), junto com outros fabricantes.
export const MICROSOFT_NAME = /^(microsoft|office 365|exchange|sharepoint|onedrive|teams|dynamics 365|power (bi|apps|automate|pages)|windows|project|visio|copilot|defender|intune|entra|enterprise mobility)/i;

/** Serviços internos da Ingram e ofertas negociadas caso a caso: não fazem sentido como item de vitrine. */
export const isInternalOffer = (service: string, name: string) => /^ingram |custom deal|special deal/i.test(service) || /^ingram micro|^gcp enablement/i.test(name);

// O que as empresas mais procuram vem primeiro; sem preço e preço de ONG, escola ou governo ficam no fim.
const popular = [/^microsoft 365 business basic/i, /^microsoft 365 business standard/i, /^microsoft 365 business premium/i, /^microsoft 365 apps for business/i, /^microsoft 365 copilot business/i, /^exchange online \(plan 1\)/i, /^power bi pro/i, /^microsoft 365 e3/i, /^office 365 e[13]/i, /^microsoft 365/i, /^office 365/i];
export function cloudRank(name: string, service: string, price: number | null) {
  const found = popular.findIndex((pattern) => pattern.test(name));
  return (/non-?profit|education|faculty|student|government|\btrial\b/i.test(name) ? 200 : 0) + (price === null ? 100 : 0) + (found >= 0 ? found : service === MICROSOFT_SERVICE ? 20 : 30);
}
