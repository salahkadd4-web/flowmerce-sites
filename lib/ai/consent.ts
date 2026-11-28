// lib/ai/consent.ts — consentement IA d'un site (case du formulaire de création).
//
// Sans ligne SiteConsent accordée, les pages d'un site n'entrent pas dans le dataset.
// Chaque accord et chaque retrait est tracé (SiteConsentEvent, journal d'audit) avec la
// version du texte et la façon dont la case a été présentée (précochée ou non). Un
// retrait exclut aussitôt le site des collectes et marque « à régénérer » les versions
// du dataset qui contenaient ses pages.

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CONSENT_PURPOSE, CONSENT_TEXT_VERSION } from "./consent-text";

export type ConsentState = { granted: boolean; grantedAt: Date | null; withdrawnAt: Date | null; textVersion: string | null };

type Tx = Prisma.TransactionClient;

/**
 * Enregistre le choix pour un site du vendeur. presentation : comment la case était
 * proposée (« precochee » à la création, « retrait » depuis Mes sites).
 */
export async function setSiteConsent(
  userId: string,
  siteId: string,
  granted: boolean,
  context: { actor: string; presentation: "precochee" | "decochee" | "retrait"; templateRef?: string | null },
): Promise<{ ok: true; state: ConsentState } | { ok: false; error: string }> {
  const site = await prisma.site.findFirst({ where: { id: siteId, tenant: { ownerUserId: userId } }, select: { id: true, tenantId: true } });
  if (!site) return { ok: false, error: "Site introuvable" };
  const current = await prisma.siteConsent.findUnique({ where: { siteId } });
  if (current && current.granted === granted) return { ok: true, state: stateOf(current) };
  const now = new Date();

  const state = await prisma.$transaction(async (tx) => {
    const consent = await tx.siteConsent.upsert({
      where: { siteId },
      create: {
        tenantId: site.tenantId,
        siteId,
        granted,
        grantedAt: granted ? now : null,
        withdrawnAt: granted ? null : now,
        textVersion: CONSENT_TEXT_VERSION,
        purpose: CONSENT_PURPOSE,
        templateRef: context.templateRef ?? null,
      },
      update: granted
        ? { granted: true, grantedAt: now, withdrawnAt: null, textVersion: CONSENT_TEXT_VERSION, purpose: CONSENT_PURPOSE }
        : { granted: false, withdrawnAt: now },
    });
    await tx.siteConsentEvent.create({
      data: { consentId: consent.id, tenantId: site.tenantId, siteId, action: granted ? "GRANT" : "WITHDRAW", textVersion: consent.textVersion, purpose: consent.purpose, actor: context.actor },
    });
    await tx.aiTrainingAuditLog.create({
      data: {
        action: granted ? "consent.grant" : "consent.withdraw",
        tenantId: site.tenantId,
        detail: { siteId, textVersion: consent.textVersion, purpose: consent.purpose, presentation: context.presentation },
      },
    });
    if (!granted) await excludeFromDataset(tx, { siteId }, "consent-withdrawn");
    return stateOf(consent);
  });
  return { ok: true, state };
}

/**
 * Exclut les copies d'un site (retrait) ou d'une page (supprimée) du dataset : plus
 * aucune version future ne les contient, et les versions qui les contenaient sont
 * marquées à régénérer avant tout nouvel entraînement.
 */
export async function excludeFromDataset(tx: Tx, source: { siteId: string } | { pageId: string }, reason: string): Promise<number> {
  const where = "siteId" in source ? { sourceSiteId: source.siteId, status: "ELIGIBLE" as const } : { sourceId: source.pageId, status: "ELIGIBLE" as const };
  const candidates = await tx.aiTrainingCandidate.findMany({ where, select: { id: true } });
  if (candidates.length === 0) return 0;
  const ids = candidates.map((c) => c.id);
  await tx.aiTrainingCandidate.updateMany({ where: { id: { in: ids } }, data: { status: "EXCLUDED", excludedAt: new Date(), excludedReason: reason } });
  const versions = await tx.aiTrainingDatasetItem.findMany({ where: { candidateId: { in: ids } }, select: { versionId: true }, distinct: ["versionId"] });
  if (versions.length) await tx.aiTrainingDatasetVersion.updateMany({ where: { id: { in: versions.map((v) => v.versionId) } }, data: { stale: true } });
  await tx.aiTrainingAuditLog.create({ data: { action: "candidate.exclude", detail: { ...source, reason, candidates: ids.length, staleVersions: versions.length } } });
  return ids.length;
}

function stateOf(consent: { granted: boolean; grantedAt: Date | null; withdrawnAt: Date | null; textVersion: string } | null): ConsentState {
  return consent
    ? { granted: consent.granted, grantedAt: consent.grantedAt, withdrawnAt: consent.withdrawnAt, textVersion: consent.textVersion }
    : { granted: false, grantedAt: null, withdrawnAt: null, textVersion: null };
}
