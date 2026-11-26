// blocks/cart/cart-store.ts — panier gardé dans le navigateur (localStorage, propre à
// chaque site : un site = une adresse). Les composants qui l'affichent se tiennent à
// jour par useSyncExternalStore, onglets compris (événement « storage »).
// Le stockage peut être refusé (navigation privée) : le panier est alors vide.

import { useCallback, useSyncExternalStore } from "react";
import { parseCart, type CartLine } from "./cart-lines";

const KEY = "fm-cart";
const EVENT = "fm-cart-change";
const EMPTY: CartLine[] = [];

let lastRaw: string | null = null;
let lastLines: CartLine[] = EMPTY;

function read(): CartLine[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  // Même texte, même tableau : useSyncExternalStore ne doit pas voir un nouvel objet.
  if (raw !== lastRaw) {
    lastRaw = raw;
    lastLines = parseCart(raw);
  }
  return lastLines;
}

function write(lines: CartLine[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Stockage refusé : le panier reste celui de la page.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(notify: () => void): () => void {
  window.addEventListener(EVENT, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(EVENT, notify);
    window.removeEventListener("storage", notify);
  };
}

export function useCart(): [CartLine[], (change: (lines: CartLine[]) => CartLine[]) => void] {
  const lines = useSyncExternalStore(subscribe, read, () => EMPTY);
  const update = useCallback((change: (lines: CartLine[]) => CartLine[]) => write(change(read())), []);
  return [lines, update];
}
