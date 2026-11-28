// lib/sites.ts — sites de l'espace vendeur.
// Toujours filtré par le propriétaire du tenant (§7 : isolation par tenant).

import type { SiteStatus, SiteType } from "@prisma/client";
import { launchChecklist, type LaunchChecklist } from "@/lib/launch-checklist";
import { prisma } from "@/lib/prisma";

export type OwnerSite = {
  id: string;
  name: string;
  subdomain: string;
  type: SiteType;
  status: SiteStatus;
  /** Page d'accueil (slug ""), ou null si elle n'existe pas. */
  homePageId: string | null;
  /** « Prêt à vendre » : ce qu'il manque pour recevoir des commandes. */
  checklist: LaunchChecklist;
  /** Case IA cochée à la création, et pas retirée depuis. */
  aiConsent: boolean;
};

export async function listSitesForOwner(ownerUserId: string): Promise<OwnerSite[]> {
  const sites = await prisma.site.findMany({
    where: { tenant: { ownerUserId } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      subdomain: true,
      type: true,
      status: true,
      tenantId: true,
      pages: { select: { id: true, slug: true, draft: true, published: true } },
      _count: { select: { shipping: true } },
      aiConsent: { select: { granted: true } },
    },
  });
  // Produits actifs du vendeur, en une requête, pour « Choisir le produit de la page ».
  const tenantIds = [...new Set(sites.map((site) => site.tenantId))];
  const active = new Set(
    tenantIds.length === 0
      ? []
      : (await prisma.product.findMany({ where: { tenantId: { in: tenantIds }, active: true }, select: { id: true } })).map((p) => p.id),
  );
  return sites.map(({ pages, _count, tenantId: _tenant, aiConsent, ...site }) => {
    const home = pages.find((page) => page.slug === "") ?? null;
    const draftPages = pages.filter((page) => page.slug !== "" && page.published === null).length;
    return {
      ...site,
      homePageId: home?.id ?? null,
      aiConsent: aiConsent?.granted ?? false,
      checklist: launchChecklist({
        siteId: site.id,
        pageId: home?.id ?? null,
        draft: home?.draft ?? null,
        activeProductIds: active,
        shippingCount: _count.shipping,
        status: site.status,
        siteType: site.type,
        draftPages,
      }),
    };
  });
}
