// « Vous aimerez aussi » sous la fiche d'un produit : mêmes catégories d'abord.

import { BUYER_TEXT, type PageLang } from "@/blocks/i18n";
import type { CatalogItem } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";

export function RelatedProducts({ items, lang }: { items: CatalogItem[]; lang: PageLang }) {
  if (items.length === 0) return null;
  return (
    <section className="px-4 py-10">
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <h2 dir="auto" className="text-2xl font-bold text-ink">
          {BUYER_TEXT[lang].related}
        </h2>
        <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 lg:grid-cols-4">
          {items.map((item) => (
            <li key={item.id}>
              <ProductCard item={item} lang={lang} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
