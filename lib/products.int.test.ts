import { prisma } from "@/lib/prisma";
import { createProductForUser, findOwnedProduct, listProductsForOwner, updateProductForUser } from "@/lib/products";
import { resetDb } from "@/lib/test/db";

const A = "user-a";
const B = "user-b";

const INPUT = {
  name: "Chaussure cuir",
  description: "Faite main.",
  price: 2500,
  comparePrice: 3000,
  images: [],
  optionAxes: [{ name: "Taille", values: ["39", "40", "41"] }],
  stocks: { "Taille=39": 5, "Taille=40": 3, "Taille=41": 0 },
  active: true,
};

beforeEach(async () => {
  await resetDb();
  await prisma.tenant.create({ data: { name: "A", ownerUserId: A } });
  await prisma.tenant.create({ data: { name: "B", ownerUserId: B } });
});
afterAll(() => prisma.$disconnect());

async function stocksOf(productId: string) {
  const variants = await prisma.variant.findMany({ where: { productId } });
  return Object.fromEntries(variants.map((v) => [(v.options as Record<string, string>).Taille ?? "", v.stock]));
}

it("crée une variante par combinaison avec son stock", async () => {
  const result = await createProductForUser(A, INPUT);
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(await stocksOf(result.productId)).toEqual({ "39": 5, "40": 3, "41": 0 });
});

it("refuse la création sans tenant", async () => {
  expect(await createProductForUser("sans-site", INPUT)).toEqual({ ok: false, error: "Créez d'abord un site" });
});

it("synchronise les variantes à la mise à jour en gardant les stocks", async () => {
  const created = await createProductForUser(A, INPUT);
  if (!created.ok) throw new Error();
  const variantBefore = await prisma.variant.findFirstOrThrow({ where: { productId: created.productId, options: { equals: { Taille: "39" } } } });

  const result = await updateProductForUser(A, created.productId, {
    ...INPUT,
    optionAxes: [{ name: "Taille", values: ["39", "42"] }],
    stocks: { "Taille=39": 7, "Taille=42": 2 },
  });

  expect(result).toEqual({ ok: true, productId: created.productId });
  expect(await stocksOf(created.productId)).toEqual({ "39": 7, "42": 2 });
  const variantAfter = await prisma.variant.findFirstOrThrow({ where: { productId: created.productId, options: { equals: { Taille: "39" } } } });
  expect(variantAfter.id).toBe(variantBefore.id);
});

it("ne laisse pas un autre vendeur lire ni modifier le produit", async () => {
  const created = await createProductForUser(A, INPUT);
  if (!created.ok) throw new Error();
  expect(await findOwnedProduct(B, created.productId)).toBeNull();
  expect(await updateProductForUser(B, created.productId, { ...INPUT, price: 1 })).toEqual({ ok: false, error: "Produit introuvable" });
  expect((await prisma.product.findUniqueOrThrow({ where: { id: created.productId } })).price).toBe(2500);
  expect(await listProductsForOwner(B)).toEqual([]);
});

it("liste les produits avec leur stock total", async () => {
  await createProductForUser(A, INPUT);
  const list = await listProductsForOwner(A);
  expect(list).toEqual([expect.objectContaining({ name: "Chaussure cuir", price: 2500, totalStock: 8, active: true, image: null })]);
});

it("refuse un contenu invalide en nommant le champ", async () => {
  const result = await createProductForUser(A, { ...INPUT, price: 0 });
  expect(result).toMatchObject({ ok: false, field: "price" });
});

describe("stock modifié pendant l'édition (commande confirmée dans un autre onglet)", () => {
  const SIMPLE = { ...INPUT, optionAxes: [], stocks: { "": 10 } };

  async function productWithStock10() {
    const created = await createProductForUser(A, SIMPLE);
    if (!created.ok) throw new Error();
    const variant = await prisma.variant.findFirstOrThrow({ where: { productId: created.productId } });
    // Une confirmation retire 1 pendant que le formulaire affiche encore 10.
    await prisma.variant.update({ where: { id: variant.id }, data: { stock: 9 } });
    return { productId: created.productId, variantId: variant.id };
  }
  const stockOf = async (id: string) => (await prisma.variant.findUniqueOrThrow({ where: { id } })).stock;

  it("ne réécrit pas un stock que le vendeur n'a pas modifié", async () => {
    const { productId, variantId } = await productWithStock10();
    await updateProductForUser(A, productId, { ...SIMPLE, price: 2600, stocksLoaded: { "": 10 } });
    expect(await stockOf(variantId)).toBe(9);
  });

  it("applique seulement la différence voulue par le vendeur", async () => {
    const { productId, variantId } = await productWithStock10();
    await updateProductForUser(A, productId, { ...SIMPLE, stocks: { "": 15 }, stocksLoaded: { "": 10 } });
    expect(await stockOf(variantId)).toBe(14);
  });

  it("ne descend jamais sous zéro", async () => {
    const { productId, variantId } = await productWithStock10();
    await prisma.variant.update({ where: { id: variantId }, data: { stock: 2 } });
    await updateProductForUser(A, productId, { ...SIMPLE, stocks: { "": 5 }, stocksLoaded: { "": 10 } });
    expect(await stockOf(variantId)).toBe(0);
  });
});

describe("renommer une option", () => {
  const COLORS = { ...INPUT, optionAxes: [{ name: "Couleur", values: ["Rouge", "Bleu"] }], stocks: { "Couleur=Rouge": 7, "Couleur=Bleu": 2 } };

  async function variantsOf(productId: string) {
    const variants = await prisma.variant.findMany({ where: { productId } });
    return new Map(variants.map((v) => [Object.values(v.options as Record<string, string>).join("/"), v]));
  }

  it("garde la variante quand une valeur est renommée", async () => {
    const created = await createProductForUser(A, COLORS);
    if (!created.ok) throw new Error();
    const before = await variantsOf(created.productId);
    const result = await updateProductForUser(A, created.productId, {
      ...COLORS,
      optionAxes: [{ name: "Couleur", values: ["Bordeaux", "Bleu", "Vert"] }],
      stocks: { "Couleur=Bordeaux": 7, "Couleur=Bleu": 2, "Couleur=Vert": 4 },
      stocksLoaded: { "Couleur=Rouge": 7, "Couleur=Bleu": 2 },
      renames: [{ from: "Couleur", to: "Couleur", values: { Rouge: "Bordeaux" } }],
    });
    expect(result.ok).toBe(true);
    const after = await variantsOf(created.productId);
    expect(after.get("Bordeaux")?.id).toBe(before.get("Rouge")?.id);
    expect(after.get("Bordeaux")?.stock).toBe(7);
    expect(after.get("Bordeaux")?.options).toEqual({ Couleur: "Bordeaux" });
    expect(after.get("Vert")?.stock).toBe(4);
    expect(after.has("Rouge")).toBe(false);
  });

  it("garde les variantes quand l'option est renommée", async () => {
    const created = await createProductForUser(A, INPUT);
    if (!created.ok) throw new Error();
    const before = await prisma.variant.findMany({ where: { productId: created.productId }, orderBy: { id: "asc" } });
    await updateProductForUser(A, created.productId, {
      ...INPUT,
      optionAxes: [{ name: "Pointure", values: ["39", "40", "41"] }],
      stocks: { "Pointure=39": 5, "Pointure=40": 3, "Pointure=41": 0 },
      stocksLoaded: INPUT.stocks,
      renames: [{ from: "Taille", to: "Pointure", values: {} }],
    });
    const after = await prisma.variant.findMany({ where: { productId: created.productId }, orderBy: { id: "asc" } });
    expect(after.map((v) => v.id)).toEqual(before.map((v) => v.id));
    expect(after.map((v) => [(v.options as Record<string, string>).Pointure, v.stock])).toEqual(
      before.map((v) => [(v.options as Record<string, string>).Taille, v.stock]),
    );
  });

  // Le formulaire refuse deux valeurs identiques : une collision veut dire que la valeur
  // d'origine a été retirée (« Bleu » supprimé, « Rouge » retapé « Bleu »).
  it("une valeur retirée puis reprise par un renommage : la variante renommée l'emporte", async () => {
    const created = await createProductForUser(A, COLORS);
    if (!created.ok) throw new Error();
    const rouge = (await variantsOf(created.productId)).get("Rouge")!.id;
    await updateProductForUser(A, created.productId, {
      ...COLORS,
      optionAxes: [{ name: "Couleur", values: ["Bleu"] }],
      stocks: { "Couleur=Bleu": 2 },
      stocksLoaded: COLORS.stocks,
      renames: [{ from: "Couleur", to: "Couleur", values: { Rouge: "Bleu" } }],
    });
    const variants = await prisma.variant.findMany({ where: { productId: created.productId } });
    expect(variants.map((v) => v.id)).toEqual([rouge]);
    expect(variants[0].options).toEqual({ Couleur: "Bleu" });
  });

  it("supprime la variante d'une valeur retirée", async () => {
    const created = await createProductForUser(A, COLORS);
    if (!created.ok) throw new Error();
    await updateProductForUser(A, created.productId, {
      ...COLORS,
      optionAxes: [{ name: "Couleur", values: ["Bleu"] }],
      stocks: { "Couleur=Bleu": 2 },
      stocksLoaded: COLORS.stocks,
      renames: [],
    });
    expect([...(await variantsOf(created.productId)).keys()]).toEqual(["Bleu"]);
  });
});

it("message en français pour une valeur trop longue", async () => {
  const result = await createProductForUser(A, { ...INPUT, optionAxes: [{ name: "Taille", values: ["x".repeat(31)] }], stocks: {} });
  expect(result).toEqual({ ok: false, field: "optionAxes", error: "30 caractères au plus" });
});
