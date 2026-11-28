"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { assertDashboardHost } from "@/lib/dashboard-host";
import { env } from "@/lib/env";
import { isPageKind } from "@/lib/page-kinds";
import { createSitePageForUser, deleteSitePageForUser, publishDraftPagesForUser, renameSitePageForUser, syncSiteChromeForUser } from "@/lib/site-pages";
import { forgetUnknownHost, siteHostTag, sitePagesTag, siteTag } from "@/lib/tenant";

export type PageActionResult = { ok: true; pageId?: string; updated?: number } | { ok: false; field?: "title" | "slug"; error: string };

const SESSION_EXPIRED: PageActionResult = { ok: false, error: "Votre session a expiré. Reconnectez-vous." };

async function userId(): Promise<string | null> {
  // Seconde barrière derrière proxy.ts : jamais d'action vendeur depuis un site.
  assertDashboardHost((await headers()).get("host"), env.DASHBOARD_HOST);
  return (await auth())?.user?.id ?? null;
}

/** Les pages publiques du site sont relues aussitôt (adresse changée, page supprimée, en-tête recopié). */
function refresh(siteId: string) {
  updateTag(sitePagesTag(siteId));
  updateTag(siteTag(siteId));
}

const text = (value: unknown) => (typeof value === "string" ? value : "");

export async function createPage(siteId: unknown, input: { title?: unknown; slug?: unknown; kind?: unknown }): Promise<PageActionResult> {
  const user = await userId();
  if (!user) return SESSION_EXPIRED;
  if (typeof siteId !== "string") return { ok: false, error: "Site introuvable" };
  const result = await createSitePageForUser(user, siteId, { title: text(input.title), slug: text(input.slug), kind: isPageKind(input.kind) ? input.kind : "blank" });
  return result.ok ? { ok: true, pageId: result.pageId } : result;
}

export async function renamePage(pageId: unknown, input: { title?: unknown; slug?: unknown }): Promise<PageActionResult> {
  const user = await userId();
  if (!user) return SESSION_EXPIRED;
  if (typeof pageId !== "string") return { ok: false, error: "Page introuvable" };
  const result = await renameSitePageForUser(user, pageId, { title: text(input.title), slug: text(input.slug) });
  if (!result.ok) return result;
  refresh(result.siteId);
  return { ok: true };
}

export async function deletePage(pageId: unknown): Promise<PageActionResult> {
  const user = await userId();
  if (!user) return SESSION_EXPIRED;
  if (typeof pageId !== "string") return { ok: false, error: "Page introuvable" };
  const result = await deleteSitePageForUser(user, pageId);
  if (!result.ok) return result;
  refresh(result.siteId);
  return { ok: true };
}

export async function syncChrome(siteId: unknown): Promise<PageActionResult> {
  const user = await userId();
  if (!user) return SESSION_EXPIRED;
  if (typeof siteId !== "string") return { ok: false, error: "Site introuvable" };
  const result = await syncSiteChromeForUser(user, siteId);
  if (!result.ok) return result;
  refresh(siteId);
  return { ok: true, updated: result.updated };
}

/** Publie d'un coup les pages encore en brouillon (pages d'une nouvelle boutique). */
export async function publishDrafts(siteId: unknown): Promise<PageActionResult> {
  const user = await userId();
  if (!user) return SESSION_EXPIRED;
  if (typeof siteId !== "string") return { ok: false, error: "Site introuvable" };
  const result = await publishDraftPagesForUser(user, siteId);
  if (!result.ok) return result;
  refresh(siteId);
  // Premier passage en ligne possible : l'adresse du site est relue tout de suite.
  updateTag(siteHostTag(`${result.subdomain}.${env.SITES_ROOT_DOMAIN}`));
  forgetUnknownHost(`${result.subdomain}.${env.SITES_ROOT_DOMAIN}`);
  return { ok: true, updated: result.published };
}
