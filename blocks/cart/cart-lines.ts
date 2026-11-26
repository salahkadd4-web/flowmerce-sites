// blocks/cart/cart-lines.ts — panier de l'acheteur : lignes, quantités, total.
// Fonctions pures. Le panier est gardé dans le navigateur (cart-store.ts) ; prix et
// nom y sont une copie pour l'affichage : le serveur relit tout à la commande.

import { MAX_QUANTITY } from "@/blocks/order-form/totals";
import type { MediaValue } from "@/blocks/shared";

export const MAX_CART_LINES = 20;

export type CartLine = {
  productId: string;
  variantId: string;
  quantity: number;
  name: string;
  price: number;
  options: Record<string, string>;
  image: MediaValue | null;
};

const clamp = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.floor(quantity)));

export function addLine(lines: CartLine[], line: CartLine): CartLine[] {
  const existing = lines.find((l) => l.variantId === line.variantId);
  if (existing) return lines.map((l) => (l === existing ? { ...l, quantity: clamp(l.quantity + line.quantity) } : l));
  if (lines.length >= MAX_CART_LINES) return lines;
  return [...lines, { ...line, quantity: clamp(line.quantity) }];
}

/** Nouvelle quantité d'une ligne ; 0 la retire. */
export function setLineQuantity(lines: CartLine[], variantId: string, quantity: number): CartLine[] {
  if (quantity <= 0) return removeLine(lines, variantId);
  return lines.map((l) => (l.variantId === variantId ? { ...l, quantity: clamp(quantity) } : l));
}

export function removeLine(lines: CartLine[], variantId: string): CartLine[] {
  return lines.filter((l) => l.variantId !== variantId);
}

export function cartSubtotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

const isText = (value: unknown, max: number): value is string => typeof value === "string" && value.length > 0 && value.length <= max;

/** Panier relu du navigateur : seules les lignes bien formées sont gardées. */
export function parseCart(raw: string | null): CartLine[] {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const lines: CartLine[] = [];
  for (const item of data.slice(0, MAX_CART_LINES)) {
    const l = item as Partial<CartLine>;
    if (!isText(l.productId, 40) || !isText(l.variantId, 40) || !isText(l.name, 120)) continue;
    if (typeof l.price !== "number" || !Number.isFinite(l.price) || typeof l.quantity !== "number") continue;
    const options = l.options && typeof l.options === "object" ? Object.fromEntries(Object.entries(l.options).filter(([k, v]) => typeof k === "string" && typeof v === "string")) : {};
    const image = l.image && typeof l.image === "object" && typeof l.image.url === "string" ? l.image : null;
    lines.push({ productId: l.productId, variantId: l.variantId, quantity: clamp(l.quantity), name: l.name, price: l.price, options, image });
  }
  return lines;
}
