// lib/tenant.ts — Flowmerce Sites
//
// Résolution hôte → site et lecture des pages, mises en cache (§4.3, étape 4).
// Les tags permettent d'invalider à la publication (Phase 1) et au changement
// de domaine (Phase 4) : revalidateTag(siteHostTag(host), "max").
//
// `unstable_cache` garde aussi les `null` (page absente). Sans limite, une page
// publiée après une première visite resterait introuvable tant qu'aucun tag n'est
// invalidé : CACHE_SECONDS borne cette durée. Les hôtes inconnus sont à part
// (lib/unknown-hosts.ts).

import { unstable_cache } from "next/cache";
import { env } from "@/lib/env";
import { normalizeHost } from "@/lib/host";
import { findPublishedPage, findPublishedSiteByHost } from "@/lib/tenant-queries";
import { createUnknownHosts, lookupKnownHost, UnknownHost } from "@/lib/unknown-hosts";

const CACHE_SECONDS = 300;

export function siteHostTag(host: string): string {
  return "site-host:" + normalizeHost(host);
}

export function sitePagesTag(siteId: string): string {
  return "site-pages:" + siteId;
}

/**
 * Tout ce qui dépend du site (pages comprises). L'invalider retire d'un coup un
 * site suspendu : findPublishedPage revérifie son statut.
 */
export function siteTag(siteId: string): string {
  return "site:" + siteId;
}

// Hôtes sans site : en mémoire bornée plutôt que dans le cache de données, où chaque
// nom inventé laissait une entrée. Une minute au plus : la publication oublie l'hôte
// tout de suite sur ce serveur (forgetUnknownHost), les autres instances le relisent
// au bout de ce délai.
const unknownHosts = createUnknownHosts({ max: 1000, ttlMs: 60_000 });

/** À la publication : l'hôte a désormais un site. */
export function forgetUnknownHost(host: string): void {
  unknownHosts.forget(normalizeHost(host));
}

export function getSiteByHost(host: string) {
  const normalized = normalizeHost(host);
  // Seuls les sites trouvés entrent dans le cache : la fonction lève UnknownHost
  // sinon, et unstable_cache ne garde pas une erreur. Un site qui cesserait d'être
  // trouvé (suppression, changement d'adresse) doit invalider siteHostTag : la
  // nouvelle lecture échouerait, et l'ancienne valeur resterait servie.
  const cached = unstable_cache(
    async () => {
      const site = await findPublishedSiteByHost(normalized, env.SITES_ROOT_DOMAIN);
      if (!site) throw new UnknownHost();
      return site;
    },
    ["site-by-host", normalized],
    { tags: [siteHostTag(normalized)], revalidate: CACHE_SECONDS },
  );
  return lookupKnownHost(normalized, unknownHosts, () =>
    cached().catch((error: unknown) => {
      if (error instanceof UnknownHost) return null;
      throw error;
    }),
  );
}

export function getPage(siteId: string, slug: string) {
  return unstable_cache(
    () => findPublishedPage(siteId, slug),
    ["page", siteId, slug],
    { tags: [sitePagesTag(siteId), siteTag(siteId)], revalidate: CACHE_SECONDS },
  )();
}
