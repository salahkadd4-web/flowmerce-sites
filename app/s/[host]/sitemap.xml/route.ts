// /sitemap.xml d'un site vendeur : pages publiées et, pour une boutique, le catalogue,
// ses catégories et ses produits actifs.

import { listCategories } from "@/lib/categories";
import { prisma } from "@/lib/prisma";
import { sitemapXml } from "@/lib/seo";
import { siteBase } from "@/lib/site-base";
import { getSiteByHost } from "@/lib/tenant";

const MAX_PRODUCTS = 5000;

// Calculé à chaque demande, pour l'hôte demandé : Next prérendrait sinon un fichier
// « sitemap.xml » unique, le même pour tous les sites.
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ host: string }> }) {
  const site = await getSiteByHost((await params).host);
  if (!site) return new Response("Not found", { status: 404 });
  const base = siteBase(site.subdomain);
  const pages = await prisma.page.findMany({ where: { siteId: site.id, published: { not: { equals: null } } }, select: { slug: true, updatedAt: true }, orderBy: { slug: "asc" } });
  const entries: { path: string; updatedAt: Date | null }[] = pages.map((page) => ({ path: page.slug ? `/${page.slug}` : "", updatedAt: page.updatedAt }));
  if (site.type === "STORE") {
    const [categories, products] = await Promise.all([
      listCategories(site.tenantId),
      prisma.product.findMany({ where: { tenantId: site.tenantId, active: true }, select: { id: true, updatedAt: true }, orderBy: { createdAt: "desc" }, take: MAX_PRODUCTS }),
    ]);
    entries.push({ path: "/catalogue", updatedAt: null });
    for (const category of categories) {
      entries.push({ path: `/categorie/${category.slug}`, updatedAt: null });
      for (const child of category.children) entries.push({ path: `/categorie/${child.slug}`, updatedAt: null });
    }
    for (const product of products) entries.push({ path: `/produit/${product.id}`, updatedAt: product.updatedAt });
  }
  return new Response(sitemapXml(base, entries), { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
