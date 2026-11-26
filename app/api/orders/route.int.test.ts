// Route POST /api/orders : réponses HTTP, de bout en bout jusqu'à la base.

import { randomUUID } from "node:crypto";
import { env } from "@/lib/env";
import { PHONE_LIMIT } from "@/lib/orders/intake";
import { prisma } from "@/lib/prisma";
import { createProductForUser } from "@/lib/products";
import { saveShippingForUser } from "@/lib/shipping";
import { createSiteForUser } from "@/lib/site-create";
import { resetDb } from "@/lib/test/db";
import { POST } from "./route";

const A = { id: "user-a", name: "A", email: "a@test.local" };
const HOST = "boutique.localhost:3100";

let productId: string;
let variantId: string;
let counter = 0;

function body(overrides: Record<string, unknown> = {}) {
  return {
    idempotencyKey: randomUUID(),
    productId,
    variantId,
    quantity: 1,
    customerName: "Amina Benali",
    phone: `0555${String(++counter).padStart(6, "0")}`,
    wilayaCode: 16,
    commune: "Alger Centre",
    address: "12 rue Didouche Mourad",
    deliveryType: "HOME",
    website: "",
    elapsedMs: 60_000,
    ...overrides,
  };
}

function post(payload: unknown, headers: Record<string, string> = {}) {
  return POST(
    new Request(`http://${HOST}/api/orders`, {
      method: "POST",
      headers: {
        host: HOST,
        origin: `http://${HOST}`,
        "content-type": "application/json",
        "x-forwarded-for": `10.1.0.${++counter}`,
        ...headers,
      },
      body: typeof payload === "string" ? payload : JSON.stringify(payload),
    }),
  );
}

beforeEach(async () => {
  await resetDb();
  const site = await createSiteForUser(A, { name: "Boutique", subdomain: "boutique" });
  if (!site.ok) throw new Error();
  await prisma.site.update({ where: { id: site.siteId }, data: { status: "PUBLISHED" } });
  await saveShippingForUser(A.id, site.siteId, [{ wilayaCode: 16, home: 400, office: 250 }]);
  const product = await createProductForUser(A.id, {
    name: "Chaussure cuir",
    description: "",
    price: 2500,
    comparePrice: null,
    images: [],
    optionAxes: [],
    stocks: { "": 50 },
    active: true,
  });
  if (!product.ok) throw new Error();
  productId = product.productId;
  variantId = (await prisma.variant.findFirstOrThrow({ where: { productId } })).id;
});
afterAll(() => prisma.$disconnect());

it("crée la commande", async () => {
  const response = await post(body());
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ reference: expect.any(String) });
});

it("rejoue la même clé d'idempotence", async () => {
  const payload = body();
  const first = await (await post(payload)).json();
  const second = await post(payload);
  expect(second.status).toBe(200);
  expect(await second.json()).toEqual({ reference: first.reference });
});

it("renvoie le champ en erreur", async () => {
  const response = await post(body({ phone: "123" }));
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ field: "phone" });
});

it("produit inconnu", async () => {
  const response = await post(body({ productId: "inconnu" }));
  expect(response.status).toBe(404);
});

it("corps trop gros", async () => {
  const response = await post("x".repeat(10_001));
  expect(response.status).toBe(413);
});

it("mauvais type de contenu", async () => {
  const response = await post(body(), { "content-type": "text/plain" });
  expect(response.status).toBe(415);
});

it("hôte vendeur", async () => {
  const response = await post(body(), { host: env.DASHBOARD_HOST, origin: `http://${env.DASHBOARD_HOST}` });
  expect(response.status).toBe(404);
});

it("trop de commandes", async () => {
  const phone = "0555999999";
  for (let i = 0; i < PHONE_LIMIT.count; i++) expect((await post(body({ phone }))).status).toBe(200);
  const response = await post(body({ phone }));
  expect(response.status).toBe(429);
});
