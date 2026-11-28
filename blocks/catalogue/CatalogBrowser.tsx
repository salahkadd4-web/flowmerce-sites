// Page du catalogue d'une boutique (/catalogue, /categorie/<adresse>) : recherche,
// catégories, tri et pagination par liens et formulaire GET — sans JavaScript.

import { Search } from "lucide-react";
import { BUYER_TEXT, fill, type PageLang } from "@/blocks/i18n";
import type { CatalogResult, CatalogSort, CatalogQuery } from "@/lib/catalogue-query";
import { ProductCard } from "./ProductCard";

export type CatalogBrowse = CatalogResult & { query: CatalogQuery };

type Props = { browse: CatalogBrowse; lang: PageLang };

const CHIP = "rounded-full border px-3.5 py-1.5 text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const ON = "border-brand bg-brand text-on-brand";
const OFF = "border-line bg-white text-ink hover:border-brand";

/** Adresse du catalogue avec ses paramètres (vides omis). */
export function catalogHref(category: string | null, params: { q?: string; tri?: CatalogSort; page?: number }): string {
  const path = category ? `/categorie/${category}` : "/catalogue";
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.tri && params.tri !== "recent") search.set("tri", params.tri);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const text = search.toString();
  return text ? `${path}?${text}` : path;
}

export function CatalogBrowser({ browse, lang }: Props) {
  const t = BUYER_TEXT[lang];
  const { query } = browse;
  const sorts: { value: CatalogSort; label: string }[] = [
    { value: "recent", label: t.sortRecent },
    { value: "prix-croissant", label: t.sortPriceAsc },
    { value: "prix-decroissant", label: t.sortPriceDesc },
    { value: "nom", label: t.sortName },
  ];
  const parent = browse.categories.find((c) => c.slug === query.category || c.children.some((child) => child.slug === query.category));

  return (
    <section className="px-4 py-10">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 dir="auto" className="text-3xl font-extrabold text-ink">
            {browse.current?.name ?? t.catalogueTitle}
          </h1>
          <p className="text-[14px] text-body">{fill(t.resultsCount, { n: browse.total })}</p>
        </div>

        <form action={query.category ? `/categorie/${query.category}` : "/catalogue"} method="get" role="search" className="flex gap-2">
          <label htmlFor="catalogue-q" className="sr-only">
            {t.searchPlaceholder}
          </label>
          <input
            id="catalogue-q"
            name="q"
            type="search"
            defaultValue={query.q}
            maxLength={80}
            placeholder={t.searchPlaceholder}
            className="min-w-0 flex-1 rounded-control border border-line bg-white px-3.5 py-3 text-base text-ink focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-brand"
          />
          {query.sort !== "recent" && <input type="hidden" name="tri" value={query.sort} />}
          <button type="submit" className="inline-flex items-center gap-2 rounded-control bg-brand px-4 py-3 font-semibold text-on-brand hover:bg-brand-dark">
            <Search size={18} aria-hidden />
            <span className="sr-only sm:not-sr-only">{t.search}</span>
          </button>
        </form>

        {browse.categories.length > 0 && (
          <nav aria-label={t.catalogueTitle} className="flex flex-col gap-2">
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              <li>
                <a href={catalogHref(null, { q: query.q, tri: query.sort })} className={`${CHIP} ${query.category === null ? ON : OFF}`} aria-current={query.category === null ? "page" : undefined}>
                  {t.allProducts}
                </a>
              </li>
              {browse.categories.map((category) => (
                <li key={category.id}>
                  <a href={catalogHref(category.slug, { q: query.q, tri: query.sort })} className={`${CHIP} ${parent?.id === category.id ? ON : OFF}`} aria-current={query.category === category.slug ? "page" : undefined}>
                    {category.name}
                  </a>
                </li>
              ))}
            </ul>
            {parent && parent.children.length > 0 && (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {parent.children.map((child) => (
                  <li key={child.id}>
                    <a href={catalogHref(child.slug, { q: query.q, tri: query.sort })} className={`${CHIP} text-[13px] ${query.category === child.slug ? ON : OFF}`} aria-current={query.category === child.slug ? "page" : undefined}>
                      {child.name}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </nav>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px]">
          <span className="font-semibold text-body">{t.sortLabel}</span>
          {sorts.map((sort) => (
            <a
              key={sort.value}
              href={catalogHref(query.category, { q: query.q, tri: sort.value })}
              aria-current={query.sort === sort.value ? "true" : undefined}
              className={`rounded-control px-1 font-semibold ${query.sort === sort.value ? "text-ink underline underline-offset-4" : "text-brand-ink hover:underline"}`}
            >
              {sort.label}
            </a>
          ))}
        </div>

        {browse.items.length === 0 ? (
          <p className="rounded-card border border-line bg-page p-8 text-center text-[15px] text-body">{t.noResults}</p>
        ) : (
          <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 sm:grid-cols-3 lg:grid-cols-4">
            {browse.items.map((item) => (
              <li key={item.id}>
                <ProductCard item={item} lang={lang} />
              </li>
            ))}
          </ul>
        )}

        {browse.pageCount > 1 && (
          <nav aria-label={fill(t.pageOf, { n: browse.page, total: browse.pageCount })} className="flex items-center justify-between gap-3">
            {browse.page > 1 ? (
              <a href={catalogHref(query.category, { q: query.q, tri: query.sort, page: browse.page - 1 })} rel="prev" className={`${CHIP} ${OFF}`}>
                {t.previous}
              </a>
            ) : (
              <span />
            )}
            <span className="text-[14px] text-body">{fill(t.pageOf, { n: browse.page, total: browse.pageCount })}</span>
            {browse.page < browse.pageCount ? (
              <a href={catalogHref(query.category, { q: query.q, tri: query.sort, page: browse.page + 1 })} rel="next" className={`${CHIP} ${OFF}`}>
                {t.next}
              </a>
            ) : (
              <span />
            )}
          </nav>
        )}
      </div>
    </section>
  );
}
