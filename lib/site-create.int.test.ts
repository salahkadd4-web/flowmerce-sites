import { validatePageContent } from "@/lib/page-content";
import { prisma } from "@/lib/prisma";
import { createSiteForUser } from "@/lib/site-create";
import { saveCustomTemplate } from "@/lib/custom-templates";
import { templateById } from "@/templates";
import { resetDb } from "@/lib/test/db";

const USER = { id: "user-create", name: "Amina", email: "amina@test.local" };

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

it("crée le tenant, le site en brouillon et sa page au premier site", async () => {
  const result = await createSiteForUser(USER, { name: "Ma Boutique", subdomain: "ma-boutique" });
  expect(result.ok).toBe(true);
  if (!result.ok) return;

  const tenant = await prisma.tenant.findUnique({ where: { ownerUserId: USER.id } });
  expect(tenant?.name).toBe("Amina");

  const site = await prisma.site.findUnique({ where: { id: result.siteId } });
  expect(site).toMatchObject({ name: "Ma Boutique", subdomain: "ma-boutique", type: "LANDING", status: "DRAFT", locale: "fr" });

  const page = await prisma.page.findUnique({ where: { id: result.pageId } });
  expect(page).toMatchObject({ siteId: result.siteId, slug: "", title: "Ma Boutique", published: null });
  expect(validatePageContent(page?.draft).ok).toBe(true);
});

it("crée la page à partir du modèle choisi", async () => {
  const result = await createSiteForUser(USER, { name: "Simple", subdomain: "simple", templateId: "landing-fr" });
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  const page = await prisma.page.findUniqueOrThrow({ where: { id: result.pageId } });
  expect(validatePageContent(page.draft).ok).toBe(true);
});

it("un modèle pro : le pied de page porte le nom du site", async () => {
  const result = await createSiteForUser(USER, { name: "Boutique Amina", subdomain: "amina", templateId: "mode" });
  if (!result.ok) throw new Error(result.error);
  const page = await prisma.page.findUniqueOrThrow({ where: { id: result.pageId } });
  const content = (page.draft as { content: { type: string; props: { shopName?: string } }[] }).content;
  expect(content.find((block) => block.type === "Footer")?.props.shopName).toBe("Boutique Amina");
  expect(validatePageContent(page.draft).ok).toBe(true);
});

it("crée un site à partir d'un modèle personnel du vendeur, pas de celui d'un autre", async () => {
  await createSiteForUser(USER, { name: "Premier", subdomain: "premier" });
  const saved = await saveCustomTemplate(USER.id, "Ma vitrine", "Autre", templateById("montres")!.data);
  if (!saved.ok) throw new Error(saved.error);
  const mine = await createSiteForUser(USER, { name: "Second", subdomain: "second", templateId: `perso:${saved.id}` });
  expect(mine.ok).toBe(true);
  const other = await createSiteForUser({ id: "autre", name: "B", email: "b@test.local" }, { name: "B", subdomain: "vol", templateId: `perso:${saved.id}` });
  expect(other).toEqual({ ok: false, field: "template", error: "Choisissez un modèle" });
});

it("refuse un modèle inconnu sans rien créer", async () => {
  expect(await createSiteForUser(USER, { name: "X", subdomain: "inconnu", templateId: "inconnu" })).toEqual({
    ok: false,
    field: "template",
    error: "Choisissez un modèle",
  });
  expect(await prisma.site.count()).toBe(0);
});

it("réutilise le même tenant pour un deuxième site", async () => {
  await createSiteForUser(USER, { name: "Premier", subdomain: "premier" });
  await createSiteForUser(USER, { name: "Second", subdomain: "second" });
  expect(await prisma.tenant.count()).toBe(1);
  expect(await prisma.site.count()).toBe(2);
});

it("prend l'email comme nom de tenant quand l'utilisateur n'a pas de nom", async () => {
  await createSiteForUser({ ...USER, name: null }, { name: "Boutique", subdomain: "boutique" });
  expect((await prisma.tenant.findUnique({ where: { ownerUserId: USER.id } }))?.name).toBe("amina@test.local");
});

it("refuse un sous-domaine déjà pris", async () => {
  await createSiteForUser(USER, { name: "Premier", subdomain: "pris" });
  const result = await createSiteForUser({ id: "autre", name: "B", email: "b@test.local" }, { name: "B", subdomain: "pris" });
  expect(result).toEqual({ ok: false, field: "subdomain", error: "Ce sous-domaine est déjà pris" });
});

it("refuse un sous-domaine invalide ou réservé sans rien créer", async () => {
  expect(await createSiteForUser(USER, { name: "X", subdomain: "app" })).toEqual({
    ok: false,
    field: "subdomain",
    error: "Ce sous-domaine est réservé",
  });
  expect(await prisma.tenant.count()).toBe(0);
});

it("refuse un nom vide ou trop long", async () => {
  expect(await createSiteForUser(USER, { name: "   ", subdomain: "vide" })).toEqual({
    ok: false,
    field: "name",
    error: "Donnez un nom à votre site",
  });
  expect(await createSiteForUser(USER, { name: "a".repeat(61), subdomain: "long" })).toEqual({
    ok: false,
    field: "name",
    error: "60 caractères maximum",
  });
});

it("retire l'accord quand la case est décochée", async () => {
  await createSiteForUser(USER, { name: "Premier", subdomain: "premier", aiTrainingConsent: true });
  await createSiteForUser(USER, { name: "Second", subdomain: "second", aiTrainingConsent: false });
  const tenant = await prisma.tenant.findUniqueOrThrow({ where: { ownerUserId: USER.id } });
  expect(tenant.aiTrainingConsent).toBe(false);
  expect(tenant.aiTrainingConsentAt).toBeNull();
});

it("ne touche pas l'accord quand la case n'est pas transmise", async () => {
  await createSiteForUser(USER, { name: "Premier", subdomain: "premier", aiTrainingConsent: true });
  await createSiteForUser(USER, { name: "Second", subdomain: "second" });
  expect((await prisma.tenant.findUniqueOrThrow({ where: { ownerUserId: USER.id } })).aiTrainingConsent).toBe(true);
});

describe("assistant de création : produit et livraison en une fois", () => {
  const PHOTO = { url: "/media/" + "b".repeat(32) + ".webp", width: 800, height: 800 };

  it("crée le produit, le choisit comme produit de la page, et règle la livraison partout", async () => {
    const result = await createSiteForUser(USER, {
      name: "Montres Karim",
      subdomain: "montres-karim",
      templateId: "montres",
      product: { name: "Montre Atlas", price: 4900, comparePrice: 6900, stock: 25, image: PHOTO },
      shipping: { home: 600, office: 400 },
    });
    if (!result.ok) throw new Error(result.error);

    const product = await prisma.product.findFirstOrThrow({ include: { variants: true } });
    expect(product).toMatchObject({ name: "Montre Atlas", price: 4900, comparePrice: 6900, images: [PHOTO], active: true });
    expect(product.variants).toMatchObject([{ options: {}, stock: 25 }]);

    const page = await prisma.page.findUniqueOrThrow({ where: { id: result.pageId } });
    expect((page.draft as { root: { props: { productId?: string } } }).root.props.productId).toBe(product.id);

    const rates = await prisma.shippingRate.findMany({ where: { siteId: result.siteId } });
    expect(rates.length).toBeGreaterThanOrEqual(58);
    expect(rates.every((rate) => rate.home === 600 && rate.office === 400)).toBe(true);
  });

  it("sans produit ni livraison, le site est créé comme avant", async () => {
    const result = await createSiteForUser(USER, { name: "Vide", subdomain: "vide", product: null, shipping: null });
    if (!result.ok) throw new Error(result.error);
    expect(await prisma.product.count()).toBe(0);
    expect(await prisma.shippingRate.count()).toBe(0);
  });

  it("un produit invalide est refusé avec son champ, et rien n'est créé", async () => {
    const result = await createSiteForUser(USER, {
      name: "Erreur",
      subdomain: "erreur",
      product: { name: "Montre", price: 5000, comparePrice: 4000, stock: 1, image: null },
    });
    expect(result).toMatchObject({ ok: false, field: "comparePrice" });
    expect(await prisma.site.count()).toBe(0);
  });

  it("un prix de livraison invalide est refusé", async () => {
    const result = await createSiteForUser(USER, { name: "Livraison", subdomain: "livraison", shipping: { home: -5, office: null } });
    expect(result).toMatchObject({ ok: false, field: "shippingHome" });
  });
});

describe("assistant : téléphone de la boutique", () => {
  it("le téléphone saisi va dans le pied de page", async () => {
    const result = await createSiteForUser(USER, { name: "Tel", subdomain: "tel", templateId: "mode", phone: "0555 12 34 56" });
    if (!result.ok) throw new Error(result.error);
    const page = await prisma.page.findUniqueOrThrow({ where: { id: result.pageId } });
    const footer = (page.draft as { content: { type: string; props: { phone?: string } }[] }).content.find((b) => b.type === "Footer");
    expect(footer?.props.phone).toBe("0555 12 34 56");
  });

  it("un téléphone invalide est refusé", async () => {
    expect(await createSiteForUser(USER, { name: "Tel", subdomain: "tel2", phone: "appelez-moi" })).toMatchObject({ ok: false, field: "phone" });
  });
});

describe("assistant : site en arabe", () => {
  it("le site et sa page sont en arabe, textes du modèle compris", async () => {
    const result = await createSiteForUser(USER, { name: "متجر أمينة", subdomain: "amina-ar", templateId: "mode", locale: "ar" });
    if (!result.ok) throw new Error(result.error);
    expect(await prisma.site.findUniqueOrThrow({ where: { id: result.siteId } })).toMatchObject({ locale: "ar" });
    const page = await prisma.page.findUniqueOrThrow({ where: { id: result.pageId } });
    const draft = page.draft as { root: { props: { lang: string } }; content: { type: string; props: { title?: string; shopName?: string } }[] };
    expect(draft.root.props.lang).toBe("ar");
    expect(draft.content[0].props.title).toBe("الأناقة في كل يوم");
    expect(draft.content.find((b) => b.type === "Footer")?.props.shopName).toBe("متجر أمينة");
  });

  it("une langue inconnue est ramenée au français", async () => {
    const result = await createSiteForUser(USER, { name: "Fr", subdomain: "fr-par-defaut", locale: "en" as never });
    if (!result.ok) throw new Error(result.error);
    expect(await prisma.site.findUniqueOrThrow({ where: { id: result.siteId } })).toMatchObject({ locale: "fr" });
  });
});

describe("assistant : boutique", () => {
  it("crée une boutique avec ses pages À propos, Contact et Conditions, liées par le menu", async () => {
    const result = await createSiteForUser(USER, { name: "Ma Boutique", subdomain: "ma-boutique-b", templateId: "boutique", type: "STORE", phone: "0555 12 34 56" });
    if (!result.ok) throw new Error(result.error);
    expect(await prisma.site.findUniqueOrThrow({ where: { id: result.siteId } })).toMatchObject({ type: "STORE" });
    const pages = await prisma.page.findMany({ where: { siteId: result.siteId }, orderBy: { createdAt: "asc" } });
    expect(pages.map((p) => p.slug)).toEqual(["", "a-propos", "contact", "faq", "conditions-de-vente", "confidentialite", "retours"]);
    // Les nouvelles pages reprennent l'en-tête (avec le panier) et le pied de page de l'accueil.
    const about = pages[1].draft as { content: { type: string; props: { showCart?: boolean; phone?: string } }[] };
    expect(about.content[0]).toMatchObject({ type: "Header", props: { showCart: true } });
    expect(about.content.at(-1)).toMatchObject({ type: "Footer", props: { phone: "0555 12 34 56" } });
    // Le pied de page de la boutique mène aux pages légales.
    const footer = about.content.at(-1) as unknown as { props: { links: { href: string }[] } };
    expect(footer.props.links.map((l) => l.href)).toEqual(["/conditions-de-vente", "/confidentialite", "/retours", "/faq"]);
    // La FAQ est une vraie section de questions.
    expect((pages[3].draft as { content: { type: string }[] }).content.map((b) => b.type)).toContain("Faq");
  });

  it("une boutique en arabe : pages aux titres arabes", async () => {
    const result = await createSiteForUser(USER, { name: "متجري", subdomain: "boutique-ar", templateId: "boutique", type: "STORE", locale: "ar" });
    if (!result.ok) throw new Error(result.error);
    const titles = (await prisma.page.findMany({ where: { siteId: result.siteId, slug: { not: "" } }, orderBy: { createdAt: "asc" } })).map((p) => p.title);
    expect(titles).toEqual(["من نحن", "اتصل بنا", "الأسئلة الشائعة", "شروط البيع العامة", "سياسة الخصوصية", "الإرجاع والاسترداد"]);
  });

  it("une landing page n'a pas d'autres pages", async () => {
    const result = await createSiteForUser(USER, { name: "Landing", subdomain: "landing-seule" });
    if (!result.ok) throw new Error(result.error);
    expect(await prisma.page.count({ where: { siteId: result.siteId } })).toBe(1);
    expect(await prisma.site.findUniqueOrThrow({ where: { id: result.siteId } })).toMatchObject({ type: "LANDING" });
  });
});
