// lib/pages.ts — pages vues depuis l'espace vendeur : accès, brouillon, publication.
//
// Toute lecture et toute écriture passe par le contrôle de propriété
// (site.tenant.ownerUserId). Une page d'un autre vendeur répond exactement
// comme une page inexistante : aucune fuite d'existence.

import type { Prisma, SiteStatus } from "@prisma/client";
import { validatePageContent } from "@/lib/page-content";
import { prisma } from "@/lib/prisma";

const NOT_FOUND = { ok: false as const, error: "Page introuvable" };

export type OwnedPage = {
  id: string;
  title: string;
  draft: Prisma.JsonValue;
  published: Prisma.JsonValue | null;
  site: { id: string; tenantId: string; name: string; subdomain: string; status: SiteStatus };
};

export function findOwnedPage(userId: string, pageId: string): Promise<OwnedPage | null> {
  return prisma.page.findFirst({
    where: { id: pageId, site: { tenant: { ownerUserId: userId } } },
    select: {
      id: true,
      title: true,
      draft: true,
      published: true,
      site: { select: { id: true, tenantId: true, name: true, subdomain: true, status: true } },
    },
  });
}

export async function saveDraftForUser(
  userId: string,
  pageId: string,
  data: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const page = await findOwnedPage(userId, pageId);
  if (!page) return NOT_FOUND;

  const valid = validatePageContent(data);
  if (!valid.ok) return valid;

  await prisma.page.update({
    where: { id: page.id },
    data: { draft: valid.content as Prisma.InputJsonValue },
  });
  return { ok: true };
}

export async function publishPageForUser(
  userId: string,
  pageId: string,
  data: unknown,
): Promise<{ ok: true; siteId: string; subdomain: string } | { ok: false; error: string }> {
  const page = await findOwnedPage(userId, pageId);
  if (!page) return NOT_FOUND;
  // Publier ne doit jamais lever une suspension.
  if (page.site.status === "SUSPENDED") return { ok: false, error: "Ce site est suspendu" };

  const valid = validatePageContent(data);
  if (!valid.ok) return valid;
  const content = valid.content as Prisma.InputJsonValue;

  await prisma.$transaction([
    prisma.page.update({ where: { id: page.id }, data: { draft: content, published: content } }),
    prisma.pageVersion.create({ data: { pageId: page.id, content } }),
    // Brouillon → en ligne à la première publication ; la condition sur le statut
    // évite de rouvrir un site suspendu entre la lecture et l'écriture.
    prisma.site.updateMany({ where: { id: page.site.id, status: "DRAFT" }, data: { status: "PUBLISHED" } }),
  ]);
  return { ok: true, siteId: page.site.id, subdomain: page.site.subdomain };
}

// --- Versions publiées -------------------------------------------------------

export type PageVersionCard = { id: string; publishedAt: Date; live: boolean; restorable: boolean };

/** Publications listées dans la fenêtre « Versions » (les plus anciennes restent en base). */
export const MAX_LISTED_VERSIONS = 30;

/**
 * Publications de la page, de la plus récente à la plus ancienne ; null si la page
 * est absente ou d'un autre vendeur. La plus récente est celle en ligne. Une version
 * devenue invalide (évolution des blocs) est listée sans pouvoir être restaurée.
 */
export async function listPageVersionsForUser(userId: string, pageId: string): Promise<PageVersionCard[] | null> {
  const page = await prisma.page.findFirst({
    where: { id: pageId, site: { tenant: { ownerUserId: userId } } },
    select: { published: true, updatedAt: true },
  });
  if (!page) return null;

  const versions = await prisma.pageVersion.findMany({
    where: { pageId },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: MAX_LISTED_VERSIONS,
    select: { id: true, publishedAt: true, content: true },
  });
  const online = page.published !== null;
  // Page publiée sans version enregistrée (données de départ) : sa version en ligne seule.
  if (versions.length === 0) return online ? [{ id: "live", publishedAt: page.updatedAt, live: true, restorable: false }] : [];
  return versions.map((version, index) => ({
    id: version.id,
    publishedAt: version.publishedAt,
    live: online && index === 0,
    restorable: validatePageContent(version.content).ok,
  }));
}

/** Contenu d'une publication, revalidé ; null si absente, invalide, ou d'une page d'un autre vendeur. */
export async function pageVersionForUser(userId: string, pageId: string, versionId: string): Promise<unknown | null> {
  const version = await prisma.pageVersion.findFirst({
    where: { id: versionId, pageId, page: { site: { tenant: { ownerUserId: userId } } } },
    select: { content: true },
  });
  if (!version) return null;
  const valid = validatePageContent(version.content);
  return valid.ok ? valid.content : null;
}
