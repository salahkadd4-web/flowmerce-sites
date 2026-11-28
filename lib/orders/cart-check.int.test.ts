import { checkCart } from "@/lib/orders/cart-check";
import { prisma } from "@/lib/prisma";
import { createProductForUser } from "@/lib/products";
import { createSiteForUser } from "@/lib/site-create";
import { resetDb } from "@/lib/test/db";

const A = { id: "user-cc-a", name: "A", email: "cc-a@test.local" };
const B = { id: "user-cc-b", name: "B", email: "cc-b@test.local" };
const HOST = "cc-a.localhost:3100";

async function variantOf(user: string, name: string, stock: number, active = true) {
  const created = await createProductForUser(user, { name, description: "", price: 1500, comparePrice: null, images: [], optionAxes: [], stocks: { "": stock }, active });
  if (!created.ok) throw new Error(created.error);
  const variant = await prisma.variant.findFirstOrThrow({ where: { productId: created.productId } });
  return { productId: created.productId, variantId: variant.id };
}

let n = 0;
const ctx = () => ({ host: HOST, ip: `10.9.0.${++n}` });

beforeEach(async () => {
  await resetDb();
  const site = await createSiteForUser(A, { name: "A", subdomain: "cc-a", type: "STORE" });
  await createSiteForUser(B, { name: "B", subdomain: "cc-b" });
  if (!site.ok) throw new Error();
  await prisma.site.update({ where: { id: site.siteId }, data: { status: "PUBLISHED" } });
});
afterAll(() => prisma.$disconnect());

it("donne le prix et le nom à jour, et la disponibilité de chaque article", async () => {
  const inStock = await variantOf(A.id, "Sac", 3);
  const soldOut = await variantOf(A.id, "Ceinture", 0);
  await prisma.product.update({ where: { id: inStock.productId }, data: { price: 1800, name: "Sac cabas" } });
  const result = await checkCart(ctx(), { lines: [inStock, soldOut] });
  expect(result).toEqual({
    ok: true,
    lines: [
      { variantId: inStock.variantId, available: true, price: 1800, name: "Sac cabas" },
      { variantId: soldOut.variantId, available: false, price: 1500, name: "Ceinture" },
    ],
  });
});

it("un produit désactivé ou d'un autre vendeur est indisponible, sans rien dévoiler", async () => {
  const inactive = await variantOf(A.id, "Ancien", 5, false);
  const foreign = await variantOf(B.id, "Secret", 5);
  const result = await checkCart(ctx(), { lines: [inactive, foreign] });
  expect(result).toEqual({ ok: true, lines: [{ variantId: inactive.variantId, available: false }, { variantId: foreign.variantId, available: false }] });
});

it("refuse un panier mal formé ou une boutique inconnue", async () => {
  expect(await checkCart(ctx(), { lines: [] })).toMatchObject({ ok: false, status: 400 });
  expect(await checkCart({ host: "inconnue.localhost:3100", ip: null }, { lines: [{ productId: "p", variantId: "v" }] })).toMatchObject({ ok: false, status: 404 });
});
