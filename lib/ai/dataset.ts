// lib/ai/dataset.ts — préparation du dataset du futur générateur de sites.
//
// Séparé des boutiques : tables AiTraining* uniquement, jamais appelé par une page
// publique ni par l'éditeur. Opéré par l'équipe Flowmerce (npm run ai:dataset),
// de façon asynchrone : une demande d'export (QUEUED) est traitée plus tard.
//
//   collectCandidates   copie nettoyée et classée de chaque modèle AUTORISÉ
//   buildDatasetVersion version figée des copies encore autorisées (consentement revérifié)
//   requestExport       demande d'export d'une version
//   processExports      écrit les exports demandés (JSONL), consentement revérifié
//
// Le consentement est vérifié à chaque étape : un modèle retiré entre deux étapes
// n'est jamais exporté.

import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { classifyTemplate } from "./classify";
import { CONSENT_PURPOSE } from "./consent-text";
import { contentHash, sanitizeTemplate, type Snapshot } from "./sanitize";

/** Format d'un exemple exporté (versionné, indépendant du futur modèle). */
export const EXAMPLE_FORMAT_VERSION = 1;

const EMAIL = /[^\s<>@"]+@[^\s<>@"]+\.[a-z]{2,}/i;
const PHONE = /(?:\+?\d[\s.()-]*){8,}/;
const MEDIA = /\/media\/[a-f0-9]{32}/;

/** Dernier filet avant le dataset : refuse une copie où resterait une coordonnée ou une photo du vendeur. */
export function personalDataFindings(snapshot: Snapshot): string[] {
  const findings: string[] = [];
  const text = JSON.stringify(snapshot);
  if (EMAIL.test(text)) findings.push("email");
  if (PHONE.test(text)) findings.push("téléphone");
  if (MEDIA.test(text)) findings.push("photo du vendeur");
  return findings;
}

/** Copie nettoyée de chaque modèle autorisé (une par version de contenu). */
export async function collectCandidates(): Promise<{ collected: number; skipped: number; rejected: number; excluded: number }> {
  // Défense en profondeur : une copie dont le modèle n'est plus autorisé (ou supprimé) est exclue.
  const stale = await prisma.aiTrainingCandidate.findMany({ where: { status: "ELIGIBLE" }, select: { id: true, sourceTemplateId: true } });
  const allowed = new Set(
    (await prisma.templateConsent.findMany({ where: { granted: true, templateId: { in: stale.map((c) => c.sourceTemplateId) } }, select: { templateId: true } })).map((c) => c.templateId),
  );
  const toExclude = stale.filter((c) => !allowed.has(c.sourceTemplateId)).map((c) => c.id);
  if (toExclude.length) {
    await prisma.aiTrainingCandidate.updateMany({ where: { id: { in: toExclude } }, data: { status: "EXCLUDED", excludedAt: new Date(), excludedReason: "consent-missing" } });
  }

  const templates = await prisma.customTemplate.findMany({
    where: { consent: { granted: true, purpose: CONSENT_PURPOSE } },
    select: { id: true, tenantId: true, category: true, siteType: true, data: true, consent: { select: { textVersion: true } } },
  });
  let collected = 0;
  let skipped = 0;
  let rejected = 0;
  for (const template of templates) {
    const { snapshot, removed } = sanitizeTemplate(template.data);
    const findings = personalDataFindings(snapshot);
    if (findings.length) {
      rejected++;
      await prisma.aiTrainingAuditLog.create({ data: { action: "candidate.reject", templateId: template.id, tenantId: template.tenantId, detail: { findings } } });
      continue;
    }
    const hash = contentHash(snapshot);
    const exists = await prisma.aiTrainingCandidate.findUnique({ where: { sourceTemplateId_contentHash: { sourceTemplateId: template.id, contentHash: hash } }, select: { id: true } });
    if (exists) {
      skipped++;
      continue;
    }
    const metadata = classifyTemplate(snapshot, { siteType: template.siteType, sector: template.category });
    const candidate = await prisma.aiTrainingCandidate.create({
      data: {
        sourceTemplateId: template.id,
        sourceTenantId: template.tenantId,
        contentHash: hash,
        snapshot: snapshot as unknown as Prisma.InputJsonValue,
        metadata: metadata as unknown as Prisma.InputJsonValue,
        consentTextVersion: template.consent!.textVersion,
      },
      select: { id: true },
    });
    await prisma.aiTrainingAuditLog.create({ data: { action: "candidate.collect", templateId: template.id, tenantId: template.tenantId, candidateId: candidate.id, detail: { removed, contentHash: hash } } });
    collected++;
  }
  return { collected, skipped, rejected, excluded: toExclude.length };
}

/** Nouvelle version du dataset : la dernière copie de chaque modèle encore autorisé. */
export async function buildDatasetVersion(datasetName: string, purpose = CONSENT_PURPOSE): Promise<{ versionId: string; version: number; itemCount: number }> {
  const dataset = await prisma.aiTrainingDataset.upsert({ where: { name: datasetName }, update: {}, create: { name: datasetName, purpose } });
  const candidates = await prisma.aiTrainingCandidate.findMany({ where: { status: "ELIGIBLE" }, orderBy: { createdAt: "desc" } });
  const granted = new Set(
    (await prisma.templateConsent.findMany({ where: { granted: true, templateId: { in: candidates.map((c) => c.sourceTemplateId) } }, select: { templateId: true } })).map((c) => c.templateId),
  );
  const latest = new Map<string, string>();
  for (const candidate of candidates) {
    if (granted.has(candidate.sourceTemplateId) && !latest.has(candidate.sourceTemplateId)) latest.set(candidate.sourceTemplateId, candidate.id);
  }
  const last = await prisma.aiTrainingDatasetVersion.findFirst({ where: { datasetId: dataset.id }, orderBy: { version: "desc" }, select: { version: true } });
  const version = (last?.version ?? 0) + 1;
  const created = await prisma.aiTrainingDatasetVersion.create({
    data: { datasetId: dataset.id, version, itemCount: latest.size, items: { create: [...latest.values()].map((candidateId) => ({ candidateId })) } },
    select: { id: true },
  });
  await prisma.aiTrainingAuditLog.create({ data: { action: "version.build", versionId: created.id, detail: { dataset: datasetName, version, itemCount: latest.size } } });
  return { versionId: created.id, version, itemCount: latest.size };
}

export async function requestExport(versionId: string, requestedBy: string): Promise<{ ok: true; exportId: string } | { ok: false; error: string }> {
  const version = await prisma.aiTrainingDatasetVersion.findUnique({ where: { id: versionId }, select: { id: true, stale: true } });
  if (!version) return { ok: false, error: "Version introuvable" };
  if (version.stale) return { ok: false, error: "Version à régénérer : un modèle y a été retiré" };
  const created = await prisma.aiTrainingExport.create({ data: { versionId, requestedBy }, select: { id: true } });
  await prisma.aiTrainingAuditLog.create({ data: { action: "export.request", versionId, exportId: created.id, detail: { requestedBy } } });
  return { ok: true, exportId: created.id };
}

/** Pseudonyme stable d'un modèle source dans un export (l'identifiant réel reste en base). */
const sourceRef = (templateId: string) => createHash("sha256").update(`template:${templateId}`).digest("hex").slice(0, 16);

/** Traite les exports en attente : un fichier JSONL par export, consentement revérifié ligne par ligne. */
export async function processExports(outDir: string): Promise<{ done: number; failed: number }> {
  const queued = await prisma.aiTrainingExport.findMany({ where: { status: "QUEUED" }, orderBy: { requestedAt: "asc" }, include: { version: { include: { dataset: true } } } });
  let done = 0;
  let failed = 0;
  for (const job of queued) {
    // Un seul traitement par export, même si deux opérateurs lancent la commande.
    const claimed = await prisma.aiTrainingExport.updateMany({ where: { id: job.id, status: "QUEUED" }, data: { status: "RUNNING" } });
    if (claimed.count === 0) continue;
    try {
      const fresh = await prisma.aiTrainingDatasetVersion.findUniqueOrThrow({ where: { id: job.versionId }, select: { stale: true } });
      if (fresh.stale) throw new Error("Version à régénérer : un modèle y a été retiré");
      const items = await prisma.aiTrainingDatasetItem.findMany({ where: { versionId: job.versionId }, include: { candidate: true } });
      const granted = new Set(
        (await prisma.templateConsent.findMany({ where: { granted: true, templateId: { in: items.map((i) => i.candidate.sourceTemplateId) } }, select: { templateId: true } })).map((c) => c.templateId),
      );
      const lines: string[] = [];
      for (const { candidate } of items) {
        if (candidate.status !== "ELIGIBLE" || !granted.has(candidate.sourceTemplateId)) continue;
        if (personalDataFindings(candidate.snapshot as unknown as Snapshot).length) continue;
        lines.push(
          JSON.stringify({
            formatVersion: EXAMPLE_FORMAT_VERSION,
            exampleId: candidate.id,
            provenance: { source: sourceRef(candidate.sourceTemplateId), contentHash: candidate.contentHash, consentTextVersion: candidate.consentTextVersion, collectedAt: candidate.createdAt.toISOString() },
            metadata: candidate.metadata,
            // Configuration Puck validée par l'application : jamais du code exécutable.
            page: candidate.snapshot,
          }),
        );
      }
      await mkdir(outDir, { recursive: true });
      const file = path.join(outDir, `${job.version.dataset.name}-v${job.version.version}-${job.id}.jsonl`);
      await writeFile(file, lines.join("\n") + (lines.length ? "\n" : ""), "utf8");
      await prisma.aiTrainingExport.update({ where: { id: job.id }, data: { status: "DONE", itemCount: lines.length, location: file, completedAt: new Date() } });
      await prisma.aiTrainingAuditLog.create({ data: { action: "export.done", versionId: job.versionId, exportId: job.id, detail: { itemCount: lines.length, location: file } } });
      done++;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await prisma.aiTrainingExport.update({ where: { id: job.id }, data: { status: "FAILED", error: message, completedAt: new Date() } });
      await prisma.aiTrainingAuditLog.create({ data: { action: "export.failed", versionId: job.versionId, exportId: job.id, detail: { error: message } } });
      failed++;
    }
  }
  return { done, failed };
}

/** État du dataset, pour l'équipe (commande « status »). */
export async function datasetStatus() {
  const [eligible, excluded, versions, exports] = await Promise.all([
    prisma.aiTrainingCandidate.count({ where: { status: "ELIGIBLE" } }),
    prisma.aiTrainingCandidate.count({ where: { status: "EXCLUDED" } }),
    prisma.aiTrainingDatasetVersion.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { dataset: { select: { name: true } } } }),
    prisma.aiTrainingExport.findMany({ orderBy: { requestedAt: "desc" }, take: 10 }),
  ]);
  return {
    candidates: { eligible, excluded },
    versions: versions.map((v) => ({ id: v.id, dataset: v.dataset.name, version: v.version, itemCount: v.itemCount, stale: v.stale })),
    exports: exports.map((e) => ({ id: e.id, status: e.status, itemCount: e.itemCount, location: e.location, error: e.error })),
  };
}
