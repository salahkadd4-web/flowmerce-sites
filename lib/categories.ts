// lib/categories.ts — catégories du catalogue d'un vendeur (un niveau de
// sous-catégories). Toujours filtré par le propriétaire (§7). Supprimer une
// catégorie ne supprime aucun produit ; ses sous-catégories deviennent des catégories.

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { slugifySubdomain } from "@/lib/subdomain";

export type CategoryNode = { id: string; name: string; slug: string; children: { id: string; name: string; slug: string }[] };
type Result = { ok: true; id: string } | { ok: false; error: string };

const MAX_NAME = 60;
export const MAX_CATEGORIES = 100;

function tenantOf(userId: string) {
  return prisma.tenant.findUnique({ where: { ownerUserId: userId }, select: { id: true } });
}

function checkName(name: string): string | null {
  if (!name) return "Donnez un nom à la catégorie";
  if (name.length > MAX_NAME) return `${MAX_NAME} caractères maximum`;
  if (!slugifySubdomain(name)) return "Le nom doit contenir au moins une lettre ou un chiffre latins";
  return null;
}

const taken = (error: unknown) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";

export async function listCategoriesForUser(userId: string): Promise<CategoryNode[]> {
  const tenant = await tenantOf(userId);
  if (!tenant) return [];
  return listCategories(tenant.id);
}

/** Arbre des catégories d'un tenant (aussi lu par le site public). */
export async function listCategories(tenantId: string): Promise<CategoryNode[]> {
  const all = await prisma.category.findMany({
    where: { tenantId },
    orderBy: [{ position: "asc" }, { name: "asc" }],
    select: { id: true, name: true, slug: true, parentId: true },
  });
  return all
    .filter((c) => c.parentId === null)
    .map((c) => ({ id: c.id, name: c.name, slug: c.slug, children: all.filter((child) => child.parentId === c.id).map(({ id, name, slug }) => ({ id, name, slug })) }));
}

export async function createCategoryForUser(userId: string, input: { name: string; parentId?: string | null }): Promise<Result> {
  const tenant = await tenantOf(userId);
  if (!tenant) return { ok: false, error: "Créez d'abord un site" };
  const name = input.name.trim();
  const error = checkName(name);
  if (error) return { ok: false, error };
  if (input.parentId) {
    const parent = await prisma.category.findFirst({ where: { id: input.parentId, tenantId: tenant.id }, select: { parentId: true } });
    if (!parent) return { ok: false, error: "Catégorie parente introuvable" };
    if (parent.parentId !== null) return { ok: false, error: "Une sous-catégorie ne peut pas contenir d'autres catégories" };
  }
  if ((await prisma.category.count({ where: { tenantId: tenant.id } })) >= MAX_CATEGORIES) return { ok: false, error: `${MAX_CATEGORIES} catégories au plus` };
  try {
    const created = await prisma.category.create({
      data: { tenantId: tenant.id, parentId: input.parentId || null, name, slug: slugifySubdomain(name).slice(0, 60) },
      select: { id: true },
    });
    return { ok: true, id: created.id };
  } catch (e) {
    if (taken(e)) return { ok: false, error: "Cette catégorie existe déjà" };
    throw e;
  }
}

export async function renameCategoryForUser(userId: string, categoryId: string, input: { name: string }): Promise<Result> {
  const tenant = await tenantOf(userId);
  const category = tenant ? await prisma.category.findFirst({ where: { id: categoryId, tenantId: tenant.id }, select: { id: true } }) : null;
  if (!category) return { ok: false, error: "Catégorie introuvable" };
  const name = input.name.trim();
  const error = checkName(name);
  if (error) return { ok: false, error };
  try {
    await prisma.category.update({ where: { id: category.id }, data: { name, slug: slugifySubdomain(name).slice(0, 60) } });
    return { ok: true, id: category.id };
  } catch (e) {
    if (taken(e)) return { ok: false, error: "Cette catégorie existe déjà" };
    throw e;
  }
}

export async function deleteCategoryForUser(userId: string, categoryId: string): Promise<Result> {
  const tenant = await tenantOf(userId);
  const category = tenant ? await prisma.category.findFirst({ where: { id: categoryId, tenantId: tenant.id }, select: { id: true } }) : null;
  if (!category) return { ok: false, error: "Catégorie introuvable" };
  await prisma.category.delete({ where: { id: category.id } });
  return { ok: true, id: category.id };
}

/** Catégories demandées, si toutes appartiennent au tenant ; null sinon. */
export async function ownedCategoryIds(tenantId: string, ids: string[]): Promise<string[] | null> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return [];
  const found = await prisma.category.count({ where: { tenantId, id: { in: unique } } });
  return found === unique.length ? unique : null;
}
