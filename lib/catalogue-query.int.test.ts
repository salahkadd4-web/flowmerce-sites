import { createCategoryForUser } from "@/lib/categories";
import { CATALOG_PAGE_SIZE, parseCatalogQuery, relatedProducts, searchCatalog } from "@/lib/catalogue-query";
import { prisma } from "@/lib/prisma";
import { createProductForUser } from "@/lib/products";
import { createSiteForUser } from "@/lib/site-create";
import { resetDb } from "@/lib/test/db";

const A = { id: "user-cq-a", name: "A", email: "cq-a@test.local" };
const B = { id: "user-cq-b", name: "B", email: "cq-b@test.local" };
let tenantA: string;
let femme: string;
let robes: string;

async function product(user: string, name: string, price: number, categoryIds: string[] = [], active = true) {
  const result = await createProductForUser(user, { name, description: `Description de ${name}`, price, comparePrice: null, images: [], optionAxes: [], stocks: { "": 2 }, active, categoryIds });
  if (!result.ok) throw new Error(result.error);
  return result.productId;
}

beforeEach(async () => {
  await resetDb();
  await createSiteForUser(A, { name: "A", subdomain: "cq-a" });
  await createSiteForUser(B, { name: "B", subdomain: "cq-b" });
  tenantA = (await prisma.tenant.findUniqueOrThrow({ where: { ownerUserId: A.id } })).id;
  const f = await createCategoryForUser(A.id, { name: "Femme" });
  if (!f.ok) throw new Error();
  femme = f.id;
  const r = await createCategoryForUser(A.id, { name: "Robes", parentId: femme });
  if (!r.ok) throw new Error();
  robes = r.id;
});
afterAll(() => prisma.$disconnect());

it("lit l'adresse sans jamais échouer", () => {
  expect(parseCatalogQuery({ q: "  robe ", tri: "prix-croissant", page: "2" }, "femme")).toEqual({ q: "robe", category: "femme", sort: "prix-croissant", page: 2 });
  expect(parseCatalogQuery({ tri: "'; drop", page: "-5" }, "../x")).toEqual({ q: "", category: null, sort: "recent", page: 1 });
});

it("recherche, tri et produits actifs du vendeur seulement", async () => {
  await product(A.id, "Robe lin", 4900);
  await product(A.id, "Chemise", 2900);
  await product(A.id, "Robe soie", 9900, [], false);
  await product(B.id, "Robe d'un autre", 100);
  const found = await searchCatalog(tenantA, parseCatalogQuery({ q: "ROBE", tri: "prix-croissant" }));
  expect(found.items.map((i) => i.name)).toEqual(["Robe lin"]);
  const all = await searchCatalog(tenantA, parseCatalogQuery({ tri: "prix-decroissant" }));
  expect(all.items.map((i) => i.price)).toEqual([4900, 2900]);
});

it("une catégorie montre aussi ses sous-catégories ; une adresse inconnue est signalée", async () => {
  await product(A.id, "Robe", 4000, [robes]);
  await product(A.id, "Veste", 6000, [femme]);
  await product(A.id, "Ceinture", 1000);
  expect((await searchCatalog(tenantA, parseCatalogQuery({}, "femme"))).items.map((i) => i.name).sort()).toEqual(["Robe", "Veste"]);
  expect((await searchCatalog(tenantA, parseCatalogQuery({}, "robes"))).items.map((i) => i.name)).toEqual(["Robe"]);
  expect((await searchCatalog(tenantA, parseCatalogQuery({}, "inconnue"))).current).toBeUndefined();
});

it("pagination par pages de 24", async () => {
  for (let i = 0; i < CATALOG_PAGE_SIZE + 2; i++) await product(A.id, `Produit ${String(i).padStart(2, "0")}`, 1000 + i);
  const second = await searchCatalog(tenantA, parseCatalogQuery({ page: "2", tri: "nom" }));
  expect(second).toMatchObject({ total: CATALOG_PAGE_SIZE + 2, page: 2, pageCount: 2 });
  expect(second.items.map((i) => i.name)).toEqual(["Produit 24", "Produit 25"]);
});

it("produits similaires : même catégorie d'abord, sans le produit lui-même", async () => {
  const robe = await product(A.id, "Robe", 4000, [robes]);
  await product(A.id, "Robe 2", 4100, [robes]);
  await product(A.id, "Ceinture", 1000);
  const related = await relatedProducts(tenantA, robe);
  expect(related.map((i) => i.name)).toEqual(["Robe 2", "Ceinture"]);
});
