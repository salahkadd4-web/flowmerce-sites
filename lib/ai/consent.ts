// lib/ai/consent.ts — consentement IA, modèle personnel par modèle personnel.
//
// Jamais implicite : sans ligne TemplateConsent accordée, un modèle n'entre pas dans le
// dataset. Chaque accord et chaque retrait est tracé (TemplateConsentEvent, journal
// d'audit) avec la version du texte accepté. Un retrait exclut aussitôt le modèle des
// collectes, et marque « à régénérer » les versions du dataset qui le contenaient.

import { prisma } from "@/lib/prisma";
import { CONSENT_PURPOSE, CONSENT_TEXT_VERSION } from "./consent-text";

export type ConsentState = { granted: boolean; grantedAt: Date | null; withdrawnAt: Date | null; textVersion: string | null };

export type ConsentEventRow = { action: "GRANT" | "WITHDRAW"; at: Date; textVersion: string; actor: string };

async function ownedTemplate(userId: string, templateId: string) {
  return prisma.customTemplate.findFirst({ where: { id: templateId, tenant: { ownerUserId: userId } }, select: { id: true, tenantId: true } });
}

/** Donne (granted) ou retire le consentement d'un modèle du vendeur. actor : qui (email du vendeur). */
export async function setTemplateConsent(userId: string, templateId: string, granted: boolean, actor: string): Promise<{ ok: true; state: ConsentState } | { ok: false; error: string }> {
  const template = await ownedTemplate(userId, templateId);
  if (!template) return { ok: false, error: "Modèle introuvable" };
  const now = new Date();
  const current = await prisma.templateConsent.findUnique({ where: { templateId } });
  // Rien à faire si l'état ne change pas (pas d'événement en double dans l'historique).
  if ((current?.granted ?? false) === granted && (granted ? current?.textVersion === CONSENT_TEXT_VERSION : true)) {
    return { ok: true, state: stateOf(current) };
  }

  const state = await prisma.$transaction(async (tx) => {
    const consent = await tx.templateConsent.upsert({
      where: { templateId },
      create: {
        tenantId: template.tenantId,
        templateId,
        granted,
        grantedAt: granted ? now : null,
        withdrawnAt: granted ? null : now,
        textVersion: CONSENT_TEXT_VERSION,
        purpose: CONSENT_PURPOSE,
      },
      update: granted
        ? { granted: true, grantedAt: now, withdrawnAt: null, textVersion: CONSENT_TEXT_VERSION, purpose: CONSENT_PURPOSE }
        : { granted: false, withdrawnAt: now },
    });
    await tx.templateConsentEvent.create({
      data: { consentId: consent.id, tenantId: template.tenantId, templateId, action: granted ? "GRANT" : "WITHDRAW", textVersion: consent.textVersion, purpose: consent.purpose, actor },
    });
    await tx.aiTrainingAuditLog.create({
      data: { action: granted ? "consent.grant" : "consent.withdraw", tenantId: template.tenantId, templateId, detail: { textVersion: consent.textVersion, purpose: consent.purpose } },
    });
    if (!granted) await excludeTemplateFromDataset(tx, templateId, "consent-withdrawn");
    return stateOf(consent);
  });
  return { ok: true, state };
}

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/**
 * Exclut toutes les copies d'un modèle du dataset (retrait du consentement ou modèle
 * supprimé) : elles ne seront plus dans aucune version future, et les versions qui les
 * contenaient sont marquées à régénérer avant tout nouvel entraînement.
 */
export async function excludeTemplateFromDataset(tx: Tx, templateId: string, reason: string): Promise<number> {
  const candidates = await tx.aiTrainingCandidate.findMany({ where: { sourceTemplateId: templateId, status: "ELIGIBLE" }, select: { id: true } });
  if (candidates.length === 0) return 0;
  const ids = candidates.map((c) => c.id);
  await tx.aiTrainingCandidate.updateMany({ where: { id: { in: ids } }, data: { status: "EXCLUDED", excludedAt: new Date(), excludedReason: reason } });
  const versions = await tx.aiTrainingDatasetItem.findMany({ where: { candidateId: { in: ids } }, select: { versionId: true }, distinct: ["versionId"] });
  if (versions.length) await tx.aiTrainingDatasetVersion.updateMany({ where: { id: { in: versions.map((v) => v.versionId) } }, data: { stale: true } });
  await tx.aiTrainingAuditLog.create({ data: { action: "candidate.exclude", templateId, detail: { reason, candidates: ids.length, staleVersions: versions.length } } });
  return ids.length;
}

function stateOf(consent: { granted: boolean; grantedAt: Date | null; withdrawnAt: Date | null; textVersion: string } | null): ConsentState {
  return consent
    ? { granted: consent.granted, grantedAt: consent.grantedAt, withdrawnAt: consent.withdrawnAt, textVersion: consent.textVersion }
    : { granted: false, grantedAt: null, withdrawnAt: null, textVersion: null };
}

/** Modèles du vendeur, leur consentement et son historique (écran « Données et IA »). */
export async function listConsentsForUser(userId: string) {
  const rows = await prisma.customTemplate.findMany({
    where: { tenant: { ownerUserId: userId } },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, siteType: true, category: true, consent: { include: { events: { orderBy: { at: "desc" }, take: 20 } } } },
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    siteType: row.siteType,
    category: row.category,
    state: stateOf(row.consent),
    events: (row.consent?.events ?? []).map((e): ConsentEventRow => ({ action: e.action, at: e.at, textVersion: e.textVersion, actor: e.actor })),
  }));
}
