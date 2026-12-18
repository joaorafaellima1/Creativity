export declare const DEFAULT_MARKUP_PERCENT: number;
export declare function parseMarkup(value: unknown): number;
export declare function salePrice(pricing: { customerPrice?: number | null; mapPrice?: number | null }, markupPercent: number): number | null;
export declare function stockLabel(availability?: { available?: boolean; totalAvailability?: number } | null): { status: "disponivel" | "consulta"; label: string };
export declare function markupFor(categoryText: string | undefined, rules: { terms: string[]; percent: number }[], fallback: number): number;
