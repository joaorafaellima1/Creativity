export declare const DEFAULT_MARKUP_PERCENT: number;
export declare function parseMarkup(value: unknown): number;
export declare function salePrice(pricing: { customerPrice?: number | null; mapPrice?: number | null }, markupPercent: number): number | null;
export declare function stockLabel(availability?: { available?: boolean; totalAvailability?: number } | null): { status: "disponivel" | "consulta"; label: string };
export declare function markupFor(categoryText: string | undefined, rules: { terms: string[]; percent: number }[], fallback: number): number;
export declare function purchasable(item: { discontinued?: string | boolean; authorizedToPurchase?: string | boolean } | undefined, pna?: { productAuthorized?: boolean | string }): boolean;
export declare function earliestEta(warehouses: { quantityBackorderedEta?: string }[] | undefined): string | null;
export declare function warehouseStock(warehouses: { location?: string; warehouseId?: string; quantityAvailable?: number; quantityBackorderedEta?: string }[] | undefined): { location: string; quantity: number; eta: string | null }[];
