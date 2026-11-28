import { prisma } from "@/lib/prisma";
import { createSiteForUser } from "@/lib/site-create";
import { createSitePageForUser, deleteSitePageForUser, listSitePagesForUser, publishDraftPagesForUser, renameSitePageForUser, syncSiteChromeForUser } from "@/lib/site-pages";
import { resetDb } from "@/lib/test/db";

const USER = { id: "user-pages", name: "Amina", email: "pages@test.local" };
const OTHER = { id: "user-other", name: "Autre", email: "autre@test.local" };

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

async function newSite(locale: "fr" | "ar" = "fr") {
  const result = await createSiteForUser(USER, { name: "Boutique Amina", subdomain: `amina-${locale}`, templateId: "mode", locale, phone: "0555 12 34 56" });
  if (!result.ok) throw new Error(result.error);
  return result;
}

type Draft = { root: { props: Record<string, unknown> }; content: { type: string; props: Record<string, unknown> }[] };

it("liste les pages du site, l'accueil d'abord", async () => {
  const site = await newSite();
  await createSitePageForUser(USER.id, site.siteId, { title: "À propos", kind: "about" });
  const listed = await listSitePagesForUser(USER.id, site.siteId);
  expect(listed?.pages.map((p) => [p.slug, p.home])).toEqual([
    ["", true],
    ["a-propos", false],
  ]);
  expect(await listSitePagesForUser(OTHER.id, site.siteId)).toBeNull();
});

it("une nouvelle page reprend la langue, le thème et le pied de page de l'accueil", async () => {
  const site = await newSite();
  const created = await createSitePageForUser(USER.id, site.siteId, { title: "Conditions de vente", kind: "terms" });
  if (!created.ok) throw new Error(created.error);
  const page = await prisma.page.findUniqueOrThrow({ where: { id: created.pageId } });
  expect(page).toMatchObject({ slug: "conditions-de-vente", title: "Conditions de vente", published: null });
  const draft = page.draft as Draft;
  expect(draft.root.props).toMatchObject({ lang: "fr", headingFont: "playfair", brandColor: "#111111", stickyOrder: false });
  expect(draft.content.map((b) => b.type)).toEqual(["Text", "Footer"]);
  expect(draft.content[1].props.phone).toBe("0555 12 34 56");
  // Nouvel identifiant pour la section recopiée.
  const home = await prisma.page.findUniqueOrThrow({ where: { id: site.pageId } });
  expect(draft.content[1].props.id).not.toBe((home.draft as Draft).content.find((b) => b.type === "Footer")?.props.id);
});

it("sur un site en arabe, le contenu de la nouvelle page est en arabe", async () => {
  const site = await newSite("ar");
  const created = await createSitePageForUser(USER.id, site.siteId, { title: "من نحن", slug: "qui-sommes-nous", kind: "about" });
  if (!created.ok) throw new Error(created.error);
  const draft = (await prisma.page.findUniqueOrThrow({ where: { id: created.pageId } })).draft as Draft;
  expect(draft.root.props.lang).toBe("ar");
  expect(String(draft.content[0].props.title)).toMatch(/[؀-ۿ]/);
});

it("refuse une adresse réservée, prise ou mal écrite", async () => {
  const site = await newSite();
  expect(await createSitePageForUser(USER.id, site.siteId, { title: "Panier", kind: "blank" })).toMatchObject({ ok: false, field: "slug" });
  expect(await createSitePageForUser(USER.id, site.siteId, { title: "x", slug: "Pas Bon!", kind: "blank" })).toMatchObject({ ok: false, field: "slug" });
  await createSitePageForUser(USER.id, site.siteId, { title: "Contact", kind: "contact" });
  expect(await createSitePageForUser(USER.id, site.siteId, { title: "Contact", kind: "contact" })).toMatchObject({
    ok: false,
    field: "slug",
    error: "Cette adresse est déjà prise",
  });
  expect(await createSitePageForUser(USER.id, site.siteId, { title: " ", kind: "blank" })).toMatchObject({ ok: false, field: "title" });
  expect(await createSitePageForUser(OTHER.id, site.siteId, { title: "Pirate", kind: "blank" })).toMatchObject({ ok: false });
});

it("change l'adresse d'une page, jamais celle de l'accueil", async () => {
  const site = await newSite();
  const created = await createSitePageForUser(USER.id, site.siteId, { title: "Contact", kind: "contact" });
  if (!created.ok) throw new Error(created.error);
  expect(await renameSitePageForUser(USER.id, created.pageId, { title: "Nous écrire", slug: "nous-ecrire" })).toMatchObject({ ok: true });
  expect(await prisma.page.findUniqueOrThrow({ where: { id: created.pageId } })).toMatchObject({ slug: "nous-ecrire", title: "Nous écrire" });
  expect(await renameSitePageForUser(USER.id, site.pageId, { title: "Accueil", slug: "accueil" })).toMatchObject({ ok: false });
  expect(await renameSitePageForUser(OTHER.id, created.pageId, { title: "x", slug: "x-y" })).toMatchObject({ ok: false, error: "Page introuvable" });
});

it("supprime une page, jamais l'accueil ni la page d'un autre vendeur", async () => {
  const site = await newSite();
  const created = await createSitePageForUser(USER.id, site.siteId, { title: "Promo", kind: "blank" });
  if (!created.ok) throw new Error(created.error);
  expect(await deleteSitePageForUser(OTHER.id, created.pageId)).toMatchObject({ ok: false });
  expect(await deleteSitePageForUser(USER.id, site.pageId)).toMatchObject({ ok: false });
  expect(await deleteSitePageForUser(USER.id, created.pageId)).toMatchObject({ ok: true });
  expect(await prisma.page.count({ where: { siteId: site.siteId } })).toBe(1);
});

it("reprend l'en-tête et le pied de page de l'accueil sur les autres pages, brouillon et en ligne", async () => {
  const site = await newSite();
  const created = await createSitePageForUser(USER.id, site.siteId, { title: "Contact", kind: "contact" });
  if (!created.ok) throw new Error(created.error);
  // L'accueil change de téléphone, puis l'autre page est publiée avec l'ancien.
  const home = await prisma.page.findUniqueOrThrow({ where: { id: site.pageId } });
  const homeDraft = home.draft as Draft;
  homeDraft.content.find((b) => b.type === "Footer")!.props.phone = "0770 00 00 00";
  await prisma.page.update({ where: { id: site.pageId }, data: { draft: homeDraft as object, published: homeDraft as object } });
  const other = await prisma.page.findUniqueOrThrow({ where: { id: created.pageId } });
  await prisma.page.update({ where: { id: created.pageId }, data: { published: other.draft as object } });

  const result = await syncSiteChromeForUser(USER.id, site.siteId);
  expect(result).toMatchObject({ ok: true, updated: 1 });
  const synced = await prisma.page.findUniqueOrThrow({ where: { id: created.pageId } });
  for (const content of [synced.draft, synced.published] as Draft[]) {
    expect(content.content.find((b) => b.type === "Footer")?.props.phone).toBe("0770 00 00 00");
    expect(content.content[0].type).toBe("Text");
  }
});

it("publie d'un coup les pages en brouillon, jamais celles d'un autre vendeur", async () => {
  const site = await newSite();
  await createSitePageForUser(USER.id, site.siteId, { title: "À propos", kind: "about" });
  await createSitePageForUser(USER.id, site.siteId, { title: "Contact", kind: "contact" });
  expect(await publishDraftPagesForUser(OTHER.id, site.siteId)).toMatchObject({ ok: false });
  expect(await publishDraftPagesForUser(USER.id, site.siteId)).toMatchObject({ ok: true, published: 3 });
  const pages = await prisma.page.findMany({ where: { siteId: site.siteId } });
  expect(pages.every((p) => p.published !== null)).toBe(true);
  expect(await prisma.pageVersion.count({ where: { page: { siteId: site.siteId } } })).toBe(3);
  expect(await publishDraftPagesForUser(USER.id, site.siteId)).toMatchObject({ ok: true, published: 0 });
});
