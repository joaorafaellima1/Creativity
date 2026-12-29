export declare const gameQueries: string[];
export declare const gameGroups: { id: string; title: string; test: RegExp }[];
export declare function isGameProduct(product: { name?: string; category?: string }): boolean;
export declare function groupGameProducts<T extends { sku: string; name?: string; category?: string }>(lists: T[][]): { id: string; title: string; products: T[] }[];
