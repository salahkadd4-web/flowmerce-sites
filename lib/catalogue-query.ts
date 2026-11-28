// lib/catalogue-query.ts — catalogue public d'une boutique : recherche, catégorie,
// tri et pagination, et produits similaires. Lecture seule, filtrée par le tenant du
// site ; seuls les produits actifs sont montrés.

import type { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { toCatalogItem, type CatalogItem } from "@/lib/catalog";
import { listCategories, type CategoryNode } from "@/lib/categories";
import { productsTag, toPublicProduct } from "@/lib/product-input";
import { prisma } from "@/lib/prisma";

export const CATALOG_PAGE_SIZE = 24;
export const CATALOG_SORTS = ["recent", "prix-croissant", "prix-decroissant", "nom"] as const;
export type CatalogSort = (typeof CATALOG_SORTS)[number];

export type CatalogQuery = { q: string; category: string | null; sort: CatalogSort; page: number };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/** Paramètres de l'adresse (?q=&tri=&page=), bornés : jamais d'erreur sur une saisie bizarre. */
export function parseCatalogQuery(params: Record<string, string | string[] | undefined>, category: string | null = null): CatalogQuery {
  const q = first(params.q).trim().slice(0, 80);
  const sort = (CATALOG_SORTS as readonly string[]).includes(first(params.tri)) ? (first(params.tri) as CatalogSort) : "recent";
  const page = Math.min(1000, Math.max(1, Number.parseInt(first(params.page), 10) || 1));
  const slug = category && /^[a-z0-9-]{1,60}$/.test(category) ? category : null;
  return { q, category: slug, sort, page };
}

const ORDER: Record<CatalogSort, Prisma.ProductOrderByWithRelationInput[]> = {
  recent: [{ createdAt: "desc" }, { id: "desc" }],
  "prix-croissant": [{ price: "asc" }, { id: "asc" }],
  "prix-decroissant": [{ price: "desc" }, { id: "desc" }],
  nom: [{ name: "asc" }, { id: "asc" }],
};

export type CatalogResult = {
  items: CatalogItem[];
  total: number;
  page: number;
  pageCount: number;
  categories: CategoryNode[];
  /** Catégorie demandée (null : tout le catalogue ; undefined : adresse inconnue). */
  current: { name: string; slug: string } | null | undefined;
};

export async function searchCatalog(tenantId: string, query: CatalogQuery): Promise<CatalogResult> {
  const categories = await listCategories(tenantId);
  let current: CatalogResult["current"] = null;
  let categoryIds: string[] | null = null;
  if (query.category) {
    const parent = categories.find((c) => c.slug === query.category);
    const child = categories.flatMap((c) => c.children).find((c) => c.slug === query.category);
    const found = parent ?? child;
    if (!found) return { items: [], total: 0, page: 1, pageCount: 0, categories, current: undefined };
    current = { name: found.name, slug: found.slug };
    // Une catégorie montre aussi les produits de ses sous-catégories.
    categoryIds = parent ? [parent.id, ...parent.children.map((c) => c.id)] : [found.id];
  }
  const where: Prisma.ProductWhereInput = {
    tenantId,
    active: true,
    ...(categoryIds ? { categories: { some: { id: { in: categoryIds } } } } : {}),
    ...(query.q
      ? { OR: [{ name: { contains: query.q, mode: "insensitive" } }, { description: { contains: query.q, mode: "insensitive" } }] }
      : {}),
  };
  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: ORDER[query.sort],
      skip: (query.page - 1) * CATALOG_PAGE_SIZE,
      take: CATALOG_PAGE_SIZE,
      include: { variants: { orderBy: { id: "asc" } } },
    }),
  ]);
  return {
    items: products.map((p) => toCatalogItem(toPublicProduct(p))),
    total,
    page: query.page,
    pageCount: Math.ceil(total / CATALOG_PAGE_SIZE),
    categories,
    current,
  };
}

export function getCatalog(tenantId: string, query: CatalogQuery) {
  return unstable_cache(() => searchCatalog(tenantId, query), ["catalog", tenantId, JSON.stringify(query)], {
    tags: [productsTag(tenantId)],
    revalidate: 300,
  })();
}

/** Produits similaires : mêmes catégories d'abord, puis les plus récents ; jamais le produit lui-même. */
export async function relatedProducts(tenantId: string, productId: string, limit = 4): Promise<CatalogItem[]> {
  const own = await prisma.product.findFirst({ where: { id: productId, tenantId }, select: { categories: { select: { id: true } } } });
  const ids = own?.categories.map((c) => c.id) ?? [];
  const base = { tenantId, active: true, id: { not: productId } };
  const include = { variants: { orderBy: { id: "asc" as const } } };
  const similar = ids.length
    ? await prisma.product.findMany({ where: { ...base, categories: { some: { id: { in: ids } } } }, orderBy: { createdAt: "desc" }, take: limit, include })
    : [];
  const rest =
    similar.length < limit
      ? await prisma.product.findMany({ where: { ...base, id: { notIn: [productId, ...similar.map((p) => p.id)] } }, orderBy: { createdAt: "desc" }, take: limit - similar.length, include })
      : [];
  return [...similar, ...rest].map((p) => toCatalogItem(toPublicProduct(p)));
}

export function getRelated(tenantId: string, productId: string) {
  return unstable_cache(() => relatedProducts(tenantId, productId), ["related", tenantId, productId], { tags: [productsTag(tenantId)], revalidate: 300 })();
}
