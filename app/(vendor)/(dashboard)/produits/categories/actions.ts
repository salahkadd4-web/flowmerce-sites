"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { createCategoryForUser, deleteCategoryForUser, renameCategoryForUser } from "@/lib/categories";
import { assertDashboardHost } from "@/lib/dashboard-host";
import { env } from "@/lib/env";
import { productsTag } from "@/lib/product-input";
import { prisma } from "@/lib/prisma";

export type CategoryActionResult = { ok: true } | { ok: false; error: string };

async function userId(): Promise<string | null> {
  // Seconde barrière derrière proxy.ts : jamais d'action vendeur depuis un site.
  assertDashboardHost((await headers()).get("host"), env.DASHBOARD_HOST);
  return (await auth())?.user?.id ?? null;
}

const SESSION_EXPIRED: CategoryActionResult = { ok: false, error: "Votre session a expiré. Reconnectez-vous." };
const text = (value: unknown) => (typeof value === "string" ? value : "");

async function done(user: string, result: { ok: boolean; error?: string }): Promise<CategoryActionResult> {
  if (!result.ok) return { ok: false, error: result.error ?? "Opération impossible" };
  revalidatePath("/produits/categories");
  // Le catalogue public des sites du vendeur relit ses catégories.
  const tenant = await prisma.tenant.findUnique({ where: { ownerUserId: user }, select: { id: true } });
  if (tenant) updateTag(productsTag(tenant.id));
  return { ok: true };
}

export async function createCategory(name: unknown, parentId: unknown): Promise<CategoryActionResult> {
  const user = await userId();
  if (!user) return SESSION_EXPIRED;
  return done(user, await createCategoryForUser(user, { name: text(name), parentId: text(parentId) || null }));
}

export async function renameCategory(categoryId: unknown, name: unknown): Promise<CategoryActionResult> {
  const user = await userId();
  if (!user) return SESSION_EXPIRED;
  if (typeof categoryId !== "string") return { ok: false, error: "Catégorie introuvable" };
  return done(user, await renameCategoryForUser(user, categoryId, { name: text(name) }));
}

export async function deleteCategory(categoryId: unknown): Promise<CategoryActionResult> {
  const user = await userId();
  if (!user) return SESSION_EXPIRED;
  if (typeof categoryId !== "string") return { ok: false, error: "Catégorie introuvable" };
  return done(user, await deleteCategoryForUser(user, categoryId));
}
