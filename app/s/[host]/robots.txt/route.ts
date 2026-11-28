// /robots.txt d'un site vendeur.

import { robotsTxt } from "@/lib/seo";
import { siteBase } from "@/lib/site-base";
import { getSiteByHost } from "@/lib/tenant";

export async function GET(_request: Request, { params }: { params: Promise<{ host: string }> }) {
  const site = await getSiteByHost((await params).host);
  // Hôte sans site publié : rien à indexer.
  if (!site) return new Response("User-agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(robotsTxt(siteBase(site.subdomain)), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
