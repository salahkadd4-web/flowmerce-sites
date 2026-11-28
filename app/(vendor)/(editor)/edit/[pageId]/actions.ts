"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { assertDashboardHost } from "@/lib/dashboard-host";
import { env } from "@/lib/env";
import { listPageVersionsForUser, pageVersionForUser, publishPageForUser, saveDraftForUser, type PageVersionCard } from "@/lib/pages";
import { forgetUnknownHost, siteHostTag, sitePagesTag, siteTag } from "@/lib/tenant";
import { customTemplateForUser, deleteCustomTemplate, listCustomTemplates, saveCustomTemplate } from "@/lib/custom-templates";
import { ALL_TEMPLATES, siteTypeOf, templateById, templateData } from "@/templates";
import { isPageLang } from "@/blocks/i18n";

export type EditorActionResult = { ok: true } | { ok: false; error: string };

/** Garde commune : hôte vendeur (seconde barrière derrière proxy.ts) puis session. */
async function currentUserId(): Promise<string | null> {
  assertDashboardHost((await headers()).get("host"), env.DASHBOARD_HOST);
  const session = await auth();
  return session?.user?.id ?? null;
}

// Les arguments d'une server action arrivent du navigateur : un objet à la place
// de l'identifiant deviendrait un filtre Prisma.
const NOT_FOUND: EditorActionResult = { ok: false, error: "Page introuvable" };

export async function saveDraft(pageId: unknown, data: unknown): Promise<EditorActionResult> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: "Votre session a expiré. Reconnectez-vous." };
  if (typeof pageId !== "string") return NOT_FOUND;
  return saveDraftForUser(userId, pageId, data);
}

export async function publishPage(pageId: unknown, data: unknown): Promise<EditorActionResult> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: "Votre session a expiré. Reconnectez-vous." };
  if (typeof pageId !== "string") return NOT_FOUND;

  const result = await publishPageForUser(userId, pageId, data);
  if (!result.ok) return result;

  // Lecture immédiate de la publication par le vendeur (doc Next 16 : updateTag).
  updateTag(sitePagesTag(result.siteId));
  updateTag(siteTag(result.siteId));
  updateTag(siteHostTag(`${result.subdomain}.${env.SITES_ROOT_DOMAIN}`));
  forgetUnknownHost(`${result.subdomain}.${env.SITES_ROOT_DOMAIN}`);
  return { ok: true };
}

// ───────── Modèles (fenêtre « Modèles » de l'éditeur) ─────────

export type TemplateCardData = {
  /** « landing-fr », « mode »… pour un modèle Flowmerce ; « perso:<id> » pour un modèle du vendeur. */
  ref: string;
  name: string;
  category: string;
  description: string;
  preview: string | null;
  cover?: { image: string | null; color: string | null; title: string };
  siteType: "LANDING" | "STORE";
  /** Modèle personnel : son consentement IA est-il accordé ? */
  aiConsent?: boolean;
};

export type TemplatesState = {
  flowmerce: TemplateCardData[];
  mine: TemplateCardData[];
};

const SESSION_EXPIRED = "Votre session a expiré. Reconnectez-vous.";

export async function listTemplates(): Promise<{ ok: true; state: TemplatesState } | { ok: false; error: string }> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: SESSION_EXPIRED };
  const mine = await listCustomTemplates(userId);
  return {
    ok: true,
    state: {
      flowmerce: ALL_TEMPLATES.map((t) => ({ ref: t.id, name: t.name, category: t.category, description: t.description, preview: t.preview, cover: t.cover, siteType: siteTypeOf(t) })),
      mine: mine.map((t) => ({
        ref: `perso:${t.id}`,
        name: t.name,
        category: t.category,
        description: t.description || "Votre modèle",
        preview: null,
        cover: t.cover,
        siteType: t.siteType,
        aiConsent: t.consent.granted,
      })),
    },
  };
}

/** Contenu d'un modèle (Flowmerce, ou du vendeur lui-même), à appliquer à la page. */
export async function loadTemplate(ref: unknown, lang?: unknown): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: SESSION_EXPIRED };
  if (typeof ref !== "string") return { ok: false, error: "Modèle introuvable" };
  // Modèle Flowmerce : dans la langue de la page (sa version arabe pour une page en arabe).
  const builtIn = ref.startsWith("perso:") ? undefined : templateById(ref);
  const data = ref.startsWith("perso:") ? await customTemplateForUser(userId, ref.slice(6)) : builtIn ? templateData(builtIn, isPageLang(lang) ? lang : "fr") : null;
  return data ? { ok: true, data } : { ok: false, error: "Modèle introuvable" };
}

export async function saveAsTemplate(
  name: unknown,
  category: unknown,
  data: unknown,
  options: { description?: unknown; siteType?: unknown; aiConsent?: unknown } = {},
): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await currentUserId();
  const session = await auth();
  if (!userId) return { ok: false, error: SESSION_EXPIRED };
  const result = await saveCustomTemplate(userId, name, category, data, {
    description: options.description,
    siteType: options.siteType,
    // Seul un vrai « true » vaut accord : jamais par défaut.
    aiConsent: options.aiConsent === true,
    actor: session?.user?.email ?? userId,
  });
  return result.ok ? { ok: true } : result;
}

export async function deleteTemplate(ref: unknown): Promise<{ ok: boolean }> {
  const userId = await currentUserId();
  if (!userId || typeof ref !== "string" || !ref.startsWith("perso:")) return { ok: false };
  return { ok: await deleteCustomTemplate(userId, ref.slice(6)) };
}


export type VersionCardData = Omit<PageVersionCard, "publishedAt"> & { publishedAt: string };

/** Publications de la page, pour la fenêtre « Versions ». */
export async function listVersions(pageId: unknown): Promise<{ ok: true; versions: VersionCardData[] } | { ok: false; error: string }> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: SESSION_EXPIRED };
  if (typeof pageId !== "string") return { ok: false, error: "Page introuvable" };
  const versions = await listPageVersionsForUser(userId, pageId);
  if (!versions) return { ok: false, error: "Page introuvable" };
  return { ok: true, versions: versions.map((v) => ({ ...v, publishedAt: v.publishedAt.toISOString() })) };
}

/** Contenu d'une publication, à remettre dans le brouillon (rien n'est publié). */
export async function loadVersion(pageId: unknown, versionId: unknown): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: SESSION_EXPIRED };
  if (typeof pageId !== "string" || typeof versionId !== "string") return { ok: false, error: "Version introuvable" };
  const data = await pageVersionForUser(userId, pageId, versionId);
  return data ? { ok: true, data } : { ok: false, error: "Version introuvable" };
}
