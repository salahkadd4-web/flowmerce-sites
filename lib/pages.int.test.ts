import { findOwnedPage, listPageVersionsForUser, MAX_LISTED_VERSIONS, pageVersionForUser, publishPageForUser, saveDraftForUser } from "@/lib/pages";
import { prisma } from "@/lib/prisma";
import { createSiteForUser } from "@/lib/site-create";
import { resetDb } from "@/lib/test/db";
import template from "@/templates/landing-fr.json";

const A = { id: "user-a", name: "A", email: "a@test.local" };
const B = { id: "user-b", name: "B", email: "b@test.local" };

const EDITED = {
  ...template,
  content: template.content.map((block) =>
    block.type === "Hero" ? { ...block, props: { ...block.props, title: "Titre modifié" } } : block,
  ),
};
const INVALID = { ...template, content: [...template.content, { type: "Heading", props: { id: "h", text: "x" } }] };

let pageA: string;
let siteA: string;

beforeEach(async () => {
  await resetDb();
  const a = await createSiteForUser(A, { name: "Site A", subdomain: "site-a" });
  await createSiteForUser(B, { name: "Site B", subdomain: "site-b" });
  if (!a.ok) throw new Error("création impossible");
  pageA = a.pageId;
  siteA = a.siteId;
});
afterAll(() => prisma.$disconnect());

const draftOf = async (id: string) => (await prisma.page.findUniqueOrThrow({ where: { id } })).draft;

describe("findOwnedPage", () => {
  it("renvoie la page à son propriétaire", async () => {
    const page = await findOwnedPage(A.id, pageA);
    expect(page?.site).toMatchObject({ id: siteA, subdomain: "site-a", status: "DRAFT" });
  });

  it("ne renvoie pas la page d'un autre vendeur", async () => {
    expect(await findOwnedPage(B.id, pageA)).toBeNull();
  });

  it("renvoie null pour une page inexistante", async () => {
    expect(await findOwnedPage(A.id, "inexistante")).toBeNull();
  });
});

describe("saveDraftForUser", () => {
  it("enregistre le brouillon du propriétaire sans publier", async () => {
    expect(await saveDraftForUser(A.id, pageA, EDITED)).toEqual({ ok: true });
    const page = await prisma.page.findUniqueOrThrow({ where: { id: pageA } });
    expect((page.draft as typeof EDITED).content[0].props.title).toBe("<p>Titre modifié</p>");
    expect(page.published).toBeNull();
  });

  it("refuse le brouillon d'un autre vendeur avec le même message qu'une page absente", async () => {
    const before = await draftOf(pageA);
    expect(await saveDraftForUser(B.id, pageA, EDITED)).toEqual({ ok: false, error: "Page introuvable" });
    expect(await saveDraftForUser(B.id, "inexistante", EDITED)).toEqual({ ok: false, error: "Page introuvable" });
    expect(await draftOf(pageA)).toEqual(before);
  });

  it("refuse un contenu invalide sans rien écrire", async () => {
    const before = await draftOf(pageA);
    const result = await saveDraftForUser(A.id, pageA, INVALID);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("Heading");
    expect(await draftOf(pageA)).toEqual(before);
  });
});

describe("publishPageForUser", () => {
  it("publie, crée une version et passe le site en ligne", async () => {
    const result = await publishPageForUser(A.id, pageA, EDITED);
    expect(result).toEqual({ ok: true, siteId: siteA, subdomain: "site-a" });

    const page = await prisma.page.findUniqueOrThrow({ where: { id: pageA } });
    expect((page.published as typeof EDITED).content[0].props.title).toBe("<p>Titre modifié</p>");
    expect(page.draft).toEqual(page.published);
    expect(await prisma.pageVersion.count({ where: { pageId: pageA } })).toBe(1);
    expect((await prisma.site.findUniqueOrThrow({ where: { id: siteA } })).status).toBe("PUBLISHED");
  });

  it("garde une version par publication", async () => {
    await publishPageForUser(A.id, pageA, EDITED);
    await publishPageForUser(A.id, pageA, template);
    expect(await prisma.pageVersion.count({ where: { pageId: pageA } })).toBe(2);
  });

  it("refuse de publier la page d'un autre vendeur", async () => {
    expect(await publishPageForUser(B.id, pageA, EDITED)).toEqual({ ok: false, error: "Page introuvable" });
    expect(await prisma.pageVersion.count()).toBe(0);
  });

  it("refuse de publier un site suspendu sans rien changer", async () => {
    await prisma.site.update({ where: { id: siteA }, data: { status: "SUSPENDED" } });
    expect(await publishPageForUser(A.id, pageA, EDITED)).toEqual({ ok: false, error: "Ce site est suspendu" });
    expect((await prisma.site.findUniqueOrThrow({ where: { id: siteA } })).status).toBe("SUSPENDED");
    expect(await prisma.pageVersion.count()).toBe(0);
    expect((await prisma.page.findUniqueOrThrow({ where: { id: pageA } })).published).toBeNull();
  });

  it("refuse un contenu invalide sans rien publier", async () => {
    expect((await publishPageForUser(A.id, pageA, INVALID)).ok).toBe(false);
    expect(await prisma.pageVersion.count()).toBe(0);
  });
});

describe("versions publiées", () => {
  const publish = async (title: string) => {
    const content = {
      ...template,
      content: template.content.map((block) => (block.type === "Hero" ? { ...block, props: { ...block.props, title } } : block)),
    };
    const result = await publishPageForUser(A.id, pageA, content);
    if (!result.ok) throw new Error(result.error);
  };

  it("liste les publications, la plus récente en ligne", async () => {
    await publish("Un");
    await publish("Deux");
    await publish("Trois");
    const versions = await listPageVersionsForUser(A.id, pageA);
    expect(versions).toHaveLength(3);
    expect(versions!.map((v) => v.live)).toEqual([true, false, false]);
    expect(versions!.every((v) => v.restorable)).toBe(true);
    const times = versions!.map((v) => v.publishedAt.getTime());
    expect([...times].sort((a, b) => b - a)).toEqual(times);
    const oldest = (await pageVersionForUser(A.id, pageA, versions![2].id)) as typeof template;
    expect(oldest.content.find((b) => b.type === "Hero")?.props).toMatchObject({ title: expect.stringContaining("Un") });
  });

  it("ne liste pas les versions d'un autre vendeur", async () => {
    await publish("Un");
    const [version] = (await listPageVersionsForUser(A.id, pageA))!;
    expect(await listPageVersionsForUser(B.id, pageA)).toBeNull();
    expect(await pageVersionForUser(B.id, pageA, version.id)).toBeNull();
  });

  it("marque non restaurable une version invalide", async () => {
    await publish("Un");
    const bad = await prisma.pageVersion.create({ data: { pageId: pageA, content: { content: [{ type: "Inconnu", props: {} }] } } });
    const versions = await listPageVersionsForUser(A.id, pageA);
    expect(versions!.find((v) => v.id === bad.id)).toMatchObject({ restorable: false });
    expect(await pageVersionForUser(A.id, pageA, bad.id)).toBeNull();
  });

  it("limite la liste à 30 versions", async () => {
    await prisma.pageVersion.createMany({
      data: Array.from({ length: MAX_LISTED_VERSIONS + 1 }, (_, i) => ({ pageId: pageA, content: template, publishedAt: new Date(Date.UTC(2026, 0, 1, 0, i)) })),
    });
    await prisma.page.update({ where: { id: pageA }, data: { published: template } });
    expect(await listPageVersionsForUser(A.id, pageA)).toHaveLength(30);
  });

  it("page des données de départ : publiée sans version enregistrée", async () => {
    await prisma.page.update({ where: { id: pageA }, data: { published: template } });
    expect(await listPageVersionsForUser(A.id, pageA)).toEqual([{ id: "live", publishedAt: expect.any(Date), live: true, restorable: false }]);
  });

  it("page jamais publiée : aucune version", async () => {
    expect(await listPageVersionsForUser(A.id, pageA)).toEqual([]);
  });
});
