export type Period = { type: string; duration: number };
export type CloudActivation = {
  tenant: "new" | "existing";
  domainPrefix?: string;
  msAccountId?: string;
  street: string;
  district?: string;
  city: string;
  state: string;
  postalCode: string;
  signer: { firstName: string; lastName: string; email: string; phone: string };
  /** Data e hora em que o cliente marcou o aceite do Contrato de Cliente da Microsoft. */
  mcaAcceptedAt?: string;
};
export type CloudOrderLine = { sku: string; name: string; mpn: string; quantity: number; found: boolean; microsoft: boolean; minimumQuantity?: number; maximumQuantity?: number; cost?: { amount: number; currency: string }; billingPeriod?: Period; subscriptionPeriod?: Period };
type QuoteLike = { number: string; customer: { company: string; cnpj: string; email: string }; cloud?: CloudActivation };

export declare function parseCloudSku(sku: string): { mpn: string; subscriptionPeriod?: Period; billingPeriod?: Period };
export declare function splitName(full: string): { firstName: string; lastName: string };
export declare function missingForCloudOrder(quote: QuoteLike, lines: CloudOrderLine[]): string[];
export declare function customerPayload(quote: QuoteLike): Record<string, unknown>;
export declare function microsoftParameters(quote: QuoteLike): Record<string, unknown>[];
export declare function orderPayload(quote: QuoteLike, lines: CloudOrderLine[], customerId: string | undefined): Record<string, unknown>;
export declare function cleanDomainPrefix(value: unknown): string;
