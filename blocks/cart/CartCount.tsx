"use client";

// Pastille du nombre d'articles sur l'icône du panier de l'en-tête.

import { cartCount } from "./cart-lines";
import { useCart } from "./cart-store";

export function CartCount() {
  const [lines] = useCart();
  const count = cartCount(lines);
  if (count === 0) return null;
  return (
    <span className="absolute -end-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] leading-5 font-bold text-on-brand" aria-live="polite">
      {count > 99 ? "99+" : count}
    </span>
  );
}
