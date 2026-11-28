// lib/site-pages.ts — pages d'un site : liste, création, adresse, suppression, et
// en-tête / pied de page recopiés depuis l'accueil. Toujours filtré par le
// propriétaire (§7) ; l'accueil (slug "") ne se renomme ni ne se supprime.

import { Prisma } from "@prisma/client";
import { isPageLang, type PageLang } from "@/blocks/i18n";
import { chromeOf, INHERITED_ROOT_PROPS, kindBlocks, withChrome, type PageKind } from "@/lib/page-kinds";
import { RESERVED_PAGE_SLUGS, validatePageContent } from "@/lib/page-content";
import { excludeFromDataset } from "@/lib/ai/consent";
import { prisma } from "@/lib/prisma";
import { slugifySubdomain } from "@/lib/subdomain";

export type SitePageRow = { id: string; title: string; slug: string; home: boolean; published: boolean; updatedAt: Date };

type Field = "title" | "slug";
type Failure = { ok: false; field?: Field; error: string };

const SITE_NOT_FOUND: Failure = { ok: false, error: "Site introuvable" };
const PAGE_NOT_FOUND: Failure = { ok: false, error: "Page introuvable" };
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG = 60;
const MAX_TITLE = 80;

function ownedSite(userId: string, siteId: string) {
  return prisma.site.findFirst({ where: { id: siteId, tenant: { ownerUserId: userId } }, select: { id: true, name: true, subdomain: true, status: true, type: true } });
}

function ownedPage(userId: string, pageId: string) {
  return prisma.page.findFirst({ where: { id: pageId, site: { tenant: { ownerUserId: userId } } }, select: { id: true, slug: true, siteId: true } });
}

export async function listSitePagesForUser(userId: string, siteId: string) {
  const site = await ownedSite(userId, siteId);
  if (!site) return null;
  const pages = await prisma.page.findMany({
    where: { siteId },
    orderBy: { createdAt: "asc" },
    select: { id: true, title: true, slug: true, published: true, updatedAt: true },
  });
  const rows: SitePageRow[] = pages
    .map((page) => ({ id: page.id, title: page.title, slug: page.slug, home: page.slug === "", published: page.published !== null, updatedAt: page.updatedAt }))
    .sort((a, b) => Number(b.home) - Number(a.home));
  return { site, pages: rows };
}

function checkTitle(title: string): Failure | null {
  if (!title.trim()) return { ok: false, field: "title", error: "Donnez un titre à la page" };
  if (title.trim().length > MAX_TITLE) return { ok: false, field: "title", error: `${MAX_TITLE} caractères maximum` };
  return null;
}

function checkSlug(slug: string): Failure | null {
  if (!slug) return { ok: false, field: "slug", error: "Choisissez l'adresse de la page : lettres latines, chiffres et tirets" };
  if (slug.length > MAX_SLUG) return { ok: false, field: "slug", error: `${MAX_SLUG} caractères maximum` };
  if (!SLUG.test(slug)) return { ok: false, field: "slug", error: "Lettres minuscules, chiffres et tirets uniquement, sans tiret au début ni à la fin" };
  if (RESERVED_PAGE_SLUGS.includes(slug)) return { ok: false, field: "slug", error: "Cette adresse est réservée par le site" };
  return null;
}

const TAKEN: Failure = { ok: false, field: "slug", error: "Cette adresse est déjà prise" };

function isTaken(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createSitePageForUser(
  userId: string,
  siteId: string,
  input: { title: string; slug?: string; kind: PageKind },
): Promise<{ ok: true; pageId: string } | Failure> {
  const site = await ownedSite(userId, siteId);
  if (!site) return SITE_NOT_FOUND;
  const title = input.title.trim();
  const titleError = checkTitle(title);
  if (titleError) return titleError;
  const slug = (input.slug?.trim() || slugifySubdomain(title)).slice(0, MAX_SLUG).replace(/-+$/, "");
  const slugError = checkSlug(slug);
  if (slugError) return slugError;

  // L'accueil donne la langue, le thème, l'en-tête et le pied de page.
  const home = await prisma.page.findFirst({ where: { siteId, slug: "" }, select: { draft: true } });
  const homeRoot = ((home?.draft ?? {}) as { root?: { props?: Record<string, unknown> } }).root?.props ?? {};
  const lang: PageLang = isPageLang(homeRoot.lang) ? homeRoot.lang : "fr";
  const root: Record<string, unknown> = { title: "" };
  for (const key of INHERITED_ROOT_PROPS) if (homeRoot[key] !== undefined) root[key] = homeRoot[key];
  root.stickyOrder = false;

  const draft = withChrome({ root: { props: root }, content: kindBlocks(input.kind, lang, title) }, chromeOf(home?.draft));
  const valid = validatePageContent(draft);
  if (!valid.ok) return { ok: false, error: valid.error };

  try {
    const page = await prisma.page.create({
      data: { siteId, slug, title, draft: valid.content as Prisma.InputJsonValue },
      select: { id: true },
    });
    return { ok: true, pageId: page.id };
  } catch (error) {
    if (isTaken(error)) return TAKEN;
    throw error;
  }
}

export async function renameSitePageForUser(
  userId: string,
  pageId: string,
  input: { title: string; slug: string },
): Promise<{ ok: true; siteId: string; previousSlug: string } | Failure> {
  const page = await ownedPage(userId, pageId);
  if (!page) return PAGE_NOT_FOUND;
  const title = input.title.trim();
  const titleError = checkTitle(title);
  if (titleError) return titleError;
  if (page.slug === "") {
    // L'accueil garde son adresse ; seul son titre change.
    if (input.slug.trim() !== "") return { ok: false, field: "slug", error: "L'accueil garde l'adresse du site" };
    await prisma.page.update({ where: { id: page.id }, data: { title } });
    return { ok: true, siteId: page.siteId, previousSlug: "" };
  }
  const slug = input.slug.trim();
  const slugError = checkSlug(slug);
  if (slugError) return slugError;
  try {
    await prisma.page.update({ where: { id: page.id }, data: { title, slug } });
    return { ok: true, siteId: page.siteId, previousSlug: page.slug };
  } catch (error) {
    if (isTaken(error)) return TAKEN;
    throw error;
  }
}

export async function deleteSitePageForUser(userId: string, pageId: string): Promise<{ ok: true; siteId: string; slug: string } | Failure> {
  const page = await ownedPage(userId, pageId);
  if (!page) return PAGE_NOT_FOUND;
  if (page.slug === "") return { ok: false, error: "L'accueil du site ne peut pas être supprimé" };
  await prisma.$transaction(async (tx) => {
    await tx.page.delete({ where: { id: page.id } });
    // Une page supprimée quitte aussi le dataset IA (si son site y contribuait).
    await excludeFromDataset(tx, { pageId: page.id }, "page-deleted");
  });
  return { ok: true, siteId: page.siteId, slug: page.slug };
}

/**
 * Recopie l'en-tête et le pied de page de l'accueil sur les autres pages : dans leur
 * brouillon (depuis le brouillon de l'accueil) et dans leur version en ligne (depuis
 * l'accueil en ligne, ou son brouillon s'il n'est pas encore publié).
 */
export async function syncSiteChromeForUser(userId: string, siteId: string): Promise<{ ok: true; updated: number } | Failure> {
  const site = await ownedSite(userId, siteId);
  if (!site) return SITE_NOT_FOUND;
  const pages = await prisma.page.findMany({ where: { siteId }, select: { id: true, slug: true, draft: true, published: true } });
  const home = pages.find((page) => page.slug === "");
  if (!home) return { ok: false, error: "Le site n'a pas d'accueil" };

  const updates: Prisma.PrismaPromise<unknown>[] = [];
  for (const page of pages) {
    if (page.id === home.id) continue;
    const draft = validatePageContent(withChrome(page.draft, chromeOf(home.draft)));
    const published = page.published === null ? null : validatePageContent(withChrome(page.published, chromeOf(home.published ?? home.draft)));
    if (!draft.ok) return { ok: false, error: draft.error };
    if (published && !published.ok) return { ok: false, error: published.error };
    updates.push(
      prisma.page.update({
        where: { id: page.id },
        data: {
          draft: draft.content as Prisma.InputJsonValue,
          ...(published?.ok ? { published: published.content as Prisma.InputJsonValue } : {}),
        },
      }),
    );
  }
  await prisma.$transaction(updates);
  return { ok: true, updated: updates.length };
}

/**
 * Publie toutes les pages encore en brouillon (accueil compris), telles qu'elles sont :
 * les pages d'une nouvelle boutique (À propos, FAQ, conditions…) d'un seul geste.
 */
export async function publishDraftPagesForUser(
  userId: string,
  siteId: string,
): Promise<{ ok: true; published: number; subdomain: string } | Failure> {
  const site = await ownedSite(userId, siteId);
  if (!site) return SITE_NOT_FOUND;
  if (site.status === "SUSPENDED") return { ok: false, error: "Ce site est suspendu" };
  const drafts = await prisma.page.findMany({ where: { siteId, published: { equals: Prisma.DbNull } }, select: { id: true, title: true, draft: true } });
  const operations: Prisma.PrismaPromise<unknown>[] = [];
  for (const page of drafts) {
    const valid = validatePageContent(page.draft);
    if (!valid.ok) return { ok: false, error: `« ${page.title} » : ${valid.error}` };
    const content = valid.content as Prisma.InputJsonValue;
    operations.push(prisma.page.update({ where: { id: page.id }, data: { draft: content, published: content } }));
    operations.push(prisma.pageVersion.create({ data: { pageId: page.id, content } }));
  }
  if (operations.length) {
    operations.push(prisma.site.updateMany({ where: { id: siteId, status: "DRAFT" }, data: { status: "PUBLISHED" } }));
    await prisma.$transaction(operations);
  }
  return { ok: true, published: drafts.length, subdomain: site.subdomain };
}
