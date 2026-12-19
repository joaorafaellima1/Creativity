"use client";

import { useSyncExternalStore } from "react";

/** state: UF de entrega usada no preço quando o item foi adicionado. */
/** endUserRequired: o fabricante exige os dados do usuário final (licenças e garantias). */
export type CartItem = { sku: string; name: string; brand?: string; price: number | null; state?: string; endUserRequired?: boolean; quantity: number };

const key = "creativity-orcamento-v1";
const changeEvent = "creativity-orcamento-change";
const empty: CartItem[] = [];
let cache: { raw: string | null; items: CartItem[] } = { raw: null, items: empty };

function read(): CartItem[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return empty;
  }
  if (raw === cache.raw) return cache.items;
  let items: CartItem[] = empty;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) items = parsed.filter((item) => typeof item?.sku === "string" && Number(item.quantity) > 0);
  } catch {
    items = empty;
  }
  cache = { raw, items };
  return items;
}

function write(items: CartItem[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Navegação privada pode bloquear o armazenamento.
  }
  window.dispatchEvent(new Event(changeEvent));
}

function subscribe(onChange: () => void) {
  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useQuoteCart() {
  return useSyncExternalStore(subscribe, read, () => empty);
}

export function addToCart(item: Omit<CartItem, "quantity">, quantity = 1) {
  const items = read();
  const existing = items.find((entry) => entry.sku === item.sku);
  write(existing
    ? items.map((entry) => (entry.sku === item.sku ? { ...entry, ...item, quantity: Math.min(999, entry.quantity + quantity) } : entry))
    : [...items, { ...item, quantity }]);
}

export function setQuantity(sku: string, quantity: number) {
  const value = Math.max(0, Math.min(999, Math.floor(quantity)));
  write(read().flatMap((entry) => (entry.sku !== sku ? [entry] : value ? [{ ...entry, quantity: value }] : [])));
}

export function clearCart() {
  write([]);
}

export function cartTotal(items: CartItem[]) {
  return items.reduce((sum, item) => sum + (item.price ?? 0) * item.quantity, 0);
}
