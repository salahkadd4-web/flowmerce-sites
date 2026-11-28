import { createCategoryForUser, deleteCategoryForUser, listCategoriesForUser, renameCategoryForUser } from "@/lib/categories";
import { prisma } from "@/lib/prisma";
import { createProductForUser, updateProductForUser } from "@/lib/products";
import { createSiteForUser } from "@/lib/site-create";
import { resetDb } from "@/lib/test/db";

const A = { id: "user-cat-a", name: "A", email: "cat-a@test.local" };
const B = { id: "user-cat-b", name: "B", email: "cat-b@test.local" };
const product = (categoryIds: string[] = []) => ({
  name: "Robe",
  description: "",
  price: 4000,
  comparePrice: null,
  images: [],
  optionAxes: [],
  stocks: { "": 3 },
  active: true,
  categoryIds,
});

beforeEach(async () => {
  await resetDb();
  await createSiteForUser(A, { name: "A", subdomain: "cat-a" });
  await createSiteForUser(B, { name: "B", subdomain: "cat-b" });
});
afterAll(() => prisma.$disconnect());

it("crée catégories et sous-catégories, adresse calculée, liste en arbre", async () => {
  const femme = await createCategoryForUser(A.id, { name: "Femme" });
  if (!femme.ok) throw new Error(femme.error);
  const robes = await createCategoryForUser(A.id, { name: "Robes d'été", parentId: femme.id });
  if (!robes.ok) throw new Error(robes.error);
  const tree = await listCategoriesForUser(A.id);
  expect(tree.map((c) => [c.name, c.slug, c.children.map((child) => child.slug)])).toEqual([["Femme", "femme", ["robes-d-ete"]]]);
});

it("refuse un nom vide, un doublon, une sous-sous-catégorie et le parent d'un autre vendeur", async () => {
  const femme = await createCategoryForUser(A.id, { name: "Femme" });
  if (!femme.ok) throw new Error(femme.error);
  expect(await createCategoryForUser(A.id, { name: " " })).toMatchObject({ ok: false });
  expect(await createCategoryForUser(A.id, { name: "femme" })).toMatchObject({ ok: false, error: "Cette catégorie existe déjà" });
  const robes = await createCategoryForUser(A.id, { name: "Robes", parentId: femme.id });
  if (!robes.ok) throw new Error(robes.error);
  expect(await createCategoryForUser(A.id, { name: "Longues", parentId: robes.id })).toMatchObject({ ok: false });
  expect(await createCategoryForUser(B.id, { name: "Pirate", parentId: femme.id })).toMatchObject({ ok: false });
  // Le même nom chez un autre vendeur est permis.
  expect(await createCategoryForUser(B.id, { name: "Femme" })).toMatchObject({ ok: true });
});

it("range un produit dans ses catégories, jamais dans celles d'un autre vendeur", async () => {
  const mine = await createCategoryForUser(A.id, { name: "Femme" });
  const theirs = await createCategoryForUser(B.id, { name: "Homme" });
  if (!mine.ok || !theirs.ok) throw new Error();
  const created = await createProductForUser(A.id, product([mine.id]));
  if (!created.ok) throw new Error(created.error);
  const linked = await prisma.product.findUniqueOrThrow({ where: { id: created.productId }, include: { categories: true } });
  expect(linked.categories.map((c) => c.id)).toEqual([mine.id]);
  expect(await updateProductForUser(A.id, created.productId, product([theirs.id]))).toMatchObject({ ok: false, field: "categoryIds" });
  expect(await updateProductForUser(A.id, created.productId, product([]))).toMatchObject({ ok: true });
  expect((await prisma.product.findUniqueOrThrow({ where: { id: created.productId }, include: { categories: true } })).categories).toEqual([]);
});

it("renomme et supprime ; les sous-catégories d'une catégorie supprimée remontent, les produits restent", async () => {
  const femme = await createCategoryForUser(A.id, { name: "Femme" });
  if (!femme.ok) throw new Error();
  const robes = await createCategoryForUser(A.id, { name: "Robes", parentId: femme.id });
  if (!robes.ok) throw new Error();
  const created = await createProductForUser(A.id, product([femme.id]));
  if (!created.ok) throw new Error();
  expect(await renameCategoryForUser(A.id, femme.id, { name: "Femmes" })).toMatchObject({ ok: true });
  expect(await renameCategoryForUser(B.id, femme.id, { name: "Pirate" })).toMatchObject({ ok: false });
  expect(await deleteCategoryForUser(B.id, femme.id)).toMatchObject({ ok: false });
  expect(await deleteCategoryForUser(A.id, femme.id)).toMatchObject({ ok: true });
  expect(await prisma.category.findUniqueOrThrow({ where: { id: robes.id } })).toMatchObject({ parentId: null });
  expect(await prisma.product.count({ where: { id: created.productId } })).toBe(1);
});
