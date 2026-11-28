// lib/custom-templates.ts — modèles personnels d'un vendeur : une page qu'il a
// conçue, enregistrée sous un nom pour la réutiliser (dans l'éditeur ou à la
// création d'un site). Contenu validé par les schémas des blocs à l'enregistrement
// et de nouveau à l'usage. Chaque accès passe par le propriétaire (tenant.ownerUserId) :
// le modèle d'un autre vendeur répond comme un modèle absent.

import type { Prisma } from "@prisma/client";
import { validatePageContent } from "@/lib/page-content";
import { excludeTemplateFromDataset, setTemplateConsent, type ConsentState } from "@/lib/ai/consent";
import { prisma } from "@/lib/prisma";

export const MAX_CUSTOM_TEMPLATES = 20;
const MAX_NAME = 60;
const MAX_CATEGORY = 40;
const MAX_DESCRIPTION = 300;

export type SiteKind = "LANDING" | "STORE";

/** Réglages d'un modèle personnel saisis par le vendeur. */
export type TemplateMeta = { name?: unknown; category?: unknown; description?: unknown; siteType?: unknown };

export type CustomTemplateCard = {
  id: string;
  name: string;
  category: string;
  createdAt: Date;
  description: string;
  siteType: SiteKind;
  /** Consentement IA de ce modèle (lib/ai/consent.ts). */
  consent: ConsentState;
  /** Aperçu dessiné de la première section : photo ou couleur de fond, et titre. */
  cover: { image: string | null; color: string | null; title: string };
};

type SaveResult = { ok: true; id: string } | { ok: false; error: string };

/** Texte visible d'un titre (sans balises de mise en forme). */
function plainTitle(value: unknown): string {
  return typeof value === "string" ? value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) : "";
}

function coverOf(data: unknown): CustomTemplateCard["cover"] {
  const first = (data as { content?: { props?: Record<string, unknown> }[] } | null)?.content?.[0]?.props ?? {};
  const style = (first.style ?? {}) as { background?: string; backgroundColor?: string; backgroundImage?: { url?: string } | null };
  return {
    image: style.background === "image" && typeof style.backgroundImage?.url === "string" ? style.backgroundImage.url : null,
    color: style.background === "color" && typeof style.backgroundColor === "string" ? style.backgroundColor : null,
    title: plainTitle(first.title),
  };
}

function cleanMeta(meta: TemplateMeta): { ok: true; name: string; category: string; description: string; siteType: SiteKind } | { ok: false; error: string } {
  const name = typeof meta.name === "string" ? meta.name.trim() : "";
  if (!name) return { ok: false, error: "Donnez un nom au modèle" };
  if (name.length > MAX_NAME) return { ok: false, error: `${MAX_NAME} caractères maximum` };
  const category = typeof meta.category === "string" && meta.category.trim() !== "" && meta.category.trim().length <= MAX_CATEGORY ? meta.category.trim() : "Autre";
  const description = typeof meta.description === "string" ? meta.description.trim() : "";
  if (description.length > MAX_DESCRIPTION) return { ok: false, error: `Description : ${MAX_DESCRIPTION} caractères maximum` };
  return { ok: true, name, category, description, siteType: meta.siteType === "STORE" ? "STORE" : "LANDING" };
}

/** Contenu d'un modèle : un design, sans le titre d'onglet ni le produit de la page d'origine. */
function designOf(data: unknown): { ok: true; stored: unknown } | { ok: false } {
  const content = validatePageContent(data);
  if (!content.ok) return { ok: false };
  // Le titre et le produit appartiennent au site d'origine (un nouveau site prendrait sinon le titre de l'ancien).
  const { title: _title, productId: _productId, ...design } = (content.content.root?.props ?? {}) as Record<string, unknown>;
  return { ok: true, stored: { ...content.content, root: { ...content.content.root, props: { ...design, title: "" } } } };
}

export async function saveCustomTemplate(
  userId: string,
  name: unknown,
  category: unknown,
  data: unknown,
  options: { description?: unknown; siteType?: unknown; aiConsent?: boolean; actor?: string } = {},
): Promise<SaveResult> {
  const meta = cleanMeta({ name, category, description: options.description, siteType: options.siteType });
  if (!meta.ok) return meta;
  const cleanName = meta.name;
  const cleanCategory = meta.category;
  const design = designOf(data);
  if (!design.ok) return { ok: false, error: "Contenu de page invalide" };
  const stored = design.stored;

  const tenant = await prisma.tenant.findUnique({ where: { ownerUserId: userId }, select: { id: true } });
  if (!tenant) return { ok: false, error: "Créez d'abord un site" };

  // Compte et création dans la même transaction : deux enregistrements simultanés
  // ne dépassent pas la limite.
  return prisma.$transaction(async (tx) => {
    const count = await tx.customTemplate.count({ where: { tenantId: tenant.id } });
    if (count >= MAX_CUSTOM_TEMPLATES) return { ok: false as const, error: `${MAX_CUSTOM_TEMPLATES} modèles au plus : supprimez-en un` };
    const created = await tx.customTemplate.create({
      data: { tenantId: tenant.id, name: cleanName, category: cleanCategory, description: meta.description, siteType: meta.siteType, data: stored as unknown as Prisma.InputJsonValue },
      select: { id: true },
    });
    return { ok: true as const, id: created.id };
  }).then(async (result) => {
    // Case cochée seulement (jamais par défaut) : l'accord porte sur ce modèle seul.
    if (result.ok && options.aiConsent === true) await setTemplateConsent(userId, result.id, true, options.actor ?? userId);
    return result;
  });
}

/** Renomme, décrit ou reclasse un modèle ; data : remplace aussi son contenu (page actuelle). */
export async function updateCustomTemplate(userId: string, id: unknown, meta: TemplateMeta, data?: unknown): Promise<SaveResult> {
  if (typeof id !== "string") return { ok: false, error: "Modèle introuvable" };
  const row = await prisma.customTemplate.findFirst({ where: { id, tenant: { ownerUserId: userId } }, select: { id: true } });
  if (!row) return { ok: false, error: "Modèle introuvable" };
  const clean = cleanMeta(meta);
  if (!clean.ok) return clean;
  let stored: unknown;
  if (data !== undefined) {
    const design = designOf(data);
    if (!design.ok) return { ok: false, error: "Contenu de page invalide" };
    stored = design.stored;
  }
  await prisma.customTemplate.update({
    where: { id: row.id },
    data: { name: clean.name, category: clean.category, description: clean.description, siteType: clean.siteType, ...(stored ? { data: stored as Prisma.InputJsonValue } : {}) },
  });
  return { ok: true, id: row.id };
}

/** Copie d'un modèle, sans son consentement : l'accord ne vaut que pour le modèle accordé. */
export async function duplicateCustomTemplate(userId: string, id: unknown): Promise<SaveResult> {
  if (typeof id !== "string") return { ok: false, error: "Modèle introuvable" };
  const row = await prisma.customTemplate.findFirst({ where: { id, tenant: { ownerUserId: userId } } });
  if (!row) return { ok: false, error: "Modèle introuvable" };
  return prisma.$transaction(async (tx) => {
    const count = await tx.customTemplate.count({ where: { tenantId: row.tenantId } });
    if (count >= MAX_CUSTOM_TEMPLATES) return { ok: false as const, error: `${MAX_CUSTOM_TEMPLATES} modèles au plus : supprimez-en un` };
    const name = `${row.name} (copie)`.slice(0, MAX_NAME);
    const created = await tx.customTemplate.create({
      data: { tenantId: row.tenantId, name, category: row.category, description: row.description, siteType: row.siteType, data: row.data as Prisma.InputJsonValue },
      select: { id: true },
    });
    return { ok: true as const, id: created.id };
  });
}

export async function listCustomTemplates(userId: string): Promise<CustomTemplateCard[]> {
  const rows = await prisma.customTemplate.findMany({
    where: { tenant: { ownerUserId: userId } },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, category: true, createdAt: true, data: true, description: true, siteType: true, consent: true },
  });
  return rows.map(({ data, consent, ...row }) => ({
    ...row,
    consent: consent
      ? { granted: consent.granted, grantedAt: consent.grantedAt, withdrawnAt: consent.withdrawnAt, textVersion: consent.textVersion }
      : { granted: false, grantedAt: null, withdrawnAt: null, textVersion: null },
    cover: coverOf(data),
  }));
}

/** Contenu d'un modèle du vendeur, revalidé ; null s'il n'existe pas ou n'est pas à lui. */
export async function customTemplateForUser(userId: string, id: unknown): Promise<unknown | null> {
  if (typeof id !== "string") return null;
  const row = await prisma.customTemplate.findFirst({ where: { id, tenant: { ownerUserId: userId } }, select: { data: true } });
  if (!row) return null;
  const content = validatePageContent(row.data);
  return content.ok ? content.content : null;
}

export async function deleteCustomTemplate(userId: string, id: unknown): Promise<boolean> {
  if (typeof id !== "string") return false;
  return prisma.$transaction(async (tx) => {
    const result = await tx.customTemplate.deleteMany({ where: { id, tenant: { ownerUserId: userId } } });
    if (result.count !== 1) return false;
    // Un modèle supprimé quitte aussi le dataset, comme après un retrait de consentement.
    await excludeTemplateFromDataset(tx, id, "template-deleted");
    return true;
  });
}
