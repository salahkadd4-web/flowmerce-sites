// lib/products.ts — catalogue du vendeur (§2.4), toujours filtré par le propriétaire.

import type { Prisma } from "@prisma/client";
import type { MediaValue } from "@/blocks/shared";
import { applyRenames, buildVariants, productInputSchema, variantKey, type ProductInput } from "@/lib/product-input";
import { ownedCategoryIds } from "@/lib/categories";
import { prisma } from "@/lib/prisma";
import { frenchErrorMap } from "@/lib/zod-fr";

type SaveResult = { ok: true; productId: string } | { ok: false; field?: string; error: string };

const NOT_FOUND = { ok: false as const, error: "Produit introuvable" };
const BAD_CATEGORY = { ok: false as const, field: "categoryIds", error: "Catégorie introuvable" };

function parse(input: unknown): { ok: true; data: ProductInput } | { ok: false; field?: string; error: string } {
  const result = productInputSchema.safeParse(input, { errorMap: frenchErrorMap });
  if (result.success) return { ok: true, data: result.data };
  const issue = result.error.issues[0];
  return { ok: false, field: issue?.path[0] ? String(issue.path[0]) : undefined, error: issue?.message ?? "Produit invalide" };
}

function productData(data: ProductInput) {
  return {
    name: data.name,
    description: data.description,
    price: data.price,
    comparePrice: data.comparePrice,
    images: data.images as Prisma.InputJsonValue,
    optionAxes: data.optionAxes as Prisma.InputJsonValue,
    active: data.active,
  };
}

export async function createProductForUser(userId: string, input: unknown): Promise<SaveResult> {
  const tenant = await prisma.tenant.findUnique({ where: { ownerUserId: userId }, select: { id: true } });
  if (!tenant) return { ok: false, error: "Créez d'abord un site" };

  const parsed = parse(input);
  if (!parsed.ok) return parsed;
  const { data } = parsed;
  const categoryIds = await ownedCategoryIds(tenant.id, data.categoryIds ?? []);
  if (!categoryIds) return BAD_CATEGORY;

  const product = await prisma.product.create({
    data: {
      ...productData(data),
      tenantId: tenant.id,
      categories: { connect: categoryIds.map((id) => ({ id })) },
      variants: {
        create: buildVariants(data.optionAxes).map((options) => ({ options, stock: data.stocks[variantKey(options)] ?? 0 })),
      },
    },
    select: { id: true },
  });
  return { ok: true, productId: product.id };
}

export async function updateProductForUser(userId: string, productId: string, input: unknown): Promise<SaveResult> {
  const existing = await findOwnedProduct(userId, productId);
  if (!existing) return NOT_FOUND;

  const parsed = parse(input);
  if (!parsed.ok) return parsed;
  const { data } = parsed;
  const categoryIds = data.categoryIds === undefined ? undefined : await ownedCategoryIds(existing.tenantId, data.categoryIds);
  if (categoryIds === null) return BAD_CATEGORY;

  // Variantes rapprochées par leur clé, après les renommages demandés : conservées
  // (stock mis à jour, libellé renommé), créées ou supprimées. Les lignes de commande
  // gardent leur copie (variantId passe à null pour une variante supprimée).
  const wanted = new Map(buildVariants(data.optionAxes).map((options) => [variantKey(options), options]));
  const current = new Map<string, (typeof existing.variants)[number] & { loadedKey: string }>();
  for (const v of existing.variants) {
    const options = v.options as Record<string, string>;
    const loadedKey = variantKey(options);
    const key = variantKey(applyRenames(options, data.renames ?? []));
    // Deux variantes pour une même clé : le formulaire refuse les valeurs en double, donc
    // la valeur d'origine a été retirée et une autre renommée à sa place. La variante
    // renommée l'emporte (elle garde ses commandes) ; l'autre est supprimée.
    const taken = current.get(key);
    if (taken && taken.loadedKey !== key) continue;
    current.set(key, { ...v, loadedKey });
  }
  const kept = new Set([...current].filter(([key]) => wanted.has(key)).map(([, v]) => v.id));

  const operations: Prisma.PrismaPromise<unknown>[] = [
    prisma.product.update({
      where: { id: productId },
      data: { ...productData(data), ...(categoryIds ? { categories: { set: categoryIds.map((id) => ({ id })) } } : {}) },
    }),
    prisma.variant.deleteMany({
      where: { productId, id: { in: existing.variants.filter((v) => !kept.has(v.id)).map((v) => v.id) } },
    }),
    ...[...wanted].flatMap(([key, options]): Prisma.PrismaPromise<unknown>[] => {
      const stock = data.stocks[key] ?? 0;
      const found = current.get(key);
      if (!found) return [prisma.variant.create({ data: { productId, options, stock } })];

      const relabel: Prisma.PrismaPromise<unknown>[] =
        found.loadedKey === key ? [] : [prisma.variant.update({ where: { id: found.id }, data: { options: options as Prisma.InputJsonValue } })];
      // Stock chargé par le formulaire : indexé par le libellé d'avant le renommage.
      const loaded = data.stocksLoaded?.[found.loadedKey];
      if (loaded === undefined) return [prisma.variant.update({ where: { id: found.id }, data: { stock, options: options as Prisma.InputJsonValue } })];
      // Stock non modifié par le vendeur : on n'y touche pas (une confirmation a pu le baisser).
      if (stock === loaded) return relabel;
      // Sinon seulement l'écart voulu, appliqué au stock actuel, jamais sous zéro.
      return [...relabel, prisma.$executeRaw`UPDATE "Variant" SET "stock" = GREATEST("stock" + ${stock - loaded}, 0) WHERE "id" = ${found.id}`];
    }),
  ];
  await prisma.$transaction(operations);
  return { ok: true, productId };
}

export function findOwnedProduct(userId: string, productId: string) {
  return prisma.product.findFirst({
    where: { id: productId, tenant: { ownerUserId: userId } },
    include: { variants: true },
  });
}

export async function listProductsForOwner(userId: string): Promise<
  { id: string; name: string; price: number; image: MediaValue | null; totalStock: number; active: boolean }[]
> {
  const products = await prisma.product.findMany({
    where: { tenant: { ownerUserId: userId } },
    orderBy: { createdAt: "desc" },
    include: { variants: { select: { stock: true } } },
  });
  return products.map((p) => ({
    id: p.id,
    name: p.name,
    price: p.price,
    image: ((p.images as MediaValue[] | null) ?? [])[0] ?? null,
    totalStock: p.variants.reduce((sum, v) => sum + v.stock, 0),
    active: p.active,
  }));
}

/** Produits actifs du vendeur, avec variantes : pour l'éditeur (choix du produit de la page). */
export function listActiveProductsWithVariants(userId: string) {
  return prisma.product.findMany({
    where: { tenant: { ownerUserId: userId }, active: true },
    orderBy: { createdAt: "desc" },
    include: { variants: true },
  });
}
