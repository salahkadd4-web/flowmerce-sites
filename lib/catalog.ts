// lib/catalog.ts — cartes du catalogue : fonctions pures, utilisées par le site
// (lib/storefront.ts, côté serveur) et par l'aperçu de l'éditeur (navigateur).

import type { MediaValue } from "@/blocks/shared";
import type { PublicProduct } from "@/lib/product-input";

/** Produit tel que le montre une carte du catalogue. */
export type CatalogItem = { id: string; name: string; price: number; comparePrice: number | null; image: MediaValue | null; inStock: boolean };

/** Produits montrés par un catalogue : les plus récents d'abord, 48 au plus. */
export const MAX_CATALOG_ITEMS = 48;

export function toCatalogItem(product: PublicProduct): CatalogItem {
  return {
    id: product.id,
    name: product.name,
    price: product.price,
    comparePrice: product.comparePrice,
    image: product.images[0] ?? null,
    inStock: product.variants.some((variant) => variant.inStock),
  };
}

