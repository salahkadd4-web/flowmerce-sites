// lib/site-base.ts — adresse publique complète d'un site (référencement, partage).

import { env } from "@/lib/env";
import { siteUrl } from "@/lib/host";

export function siteBase(subdomain: string): string {
  return siteUrl(subdomain, { rootDomain: env.SITES_ROOT_DOMAIN, protocol: env.SITES_PROTOCOL, port: env.SITES_PORT });
}
