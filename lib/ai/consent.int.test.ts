import { CONSENT_PURPOSE, CONSENT_TEXT_VERSION } from "@/lib/ai/consent-text";
import { setSiteConsent } from "@/lib/ai/consent";
import { prisma } from "@/lib/prisma";
import { createSiteForUser } from "@/lib/site-create";
import { resetDb } from "@/lib/test/db";

const A = { id: "user-consent-a", name: "A", email: "consent-a@test.local" };
const B = { id: "user-consent-b", name: "B", email: "consent-b@test.local" };

async function site(subdomain: string, aiConsent?: boolean, user = A) {
  const created = await createSiteForUser(user, { name: subdomain, subdomain: `site-${subdomain}`, templateId: "lp-parfumerie-1", aiConsent });
  if (!created.ok) throw new Error(created.error);
  return created.siteId;
}

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

it("case non cochée : aucun consentement, jamais implicite", async () => {
  const id = await site("sans-accord");
  await site("non-transmis", false);
  expect(await prisma.siteConsent.count()).toBe(0);
  expect(await prisma.siteConsentEvent.count({ where: { siteId: id } })).toBe(0);
});

it("case cochée à la création : accord daté, version du texte, finalité et modèle de départ tracés", async () => {
  const id = await site("avec-accord", true);
  const consent = await prisma.siteConsent.findUniqueOrThrow({ where: { siteId: id }, include: { events: true } });
  expect(consent).toMatchObject({ granted: true, textVersion: CONSENT_TEXT_VERSION, purpose: CONSENT_PURPOSE, templateRef: "lp-parfumerie-1", withdrawnAt: null });
  expect(consent.grantedAt).toBeInstanceOf(Date);
  expect(consent.events.map((e) => [e.action, e.actor])).toEqual([["GRANT", A.email]]);
  const log = await prisma.aiTrainingAuditLog.findFirstOrThrow({ where: { action: "consent.grant" } });
  expect(log.detail).toMatchObject({ siteId: id, presentation: "decochee" });
});

it("le choix vaut pour ce site seulement", async () => {
  const one = await site("un", true);
  const two = await site("deux");
  expect(await prisma.siteConsent.findUnique({ where: { siteId: one } })).toMatchObject({ granted: true });
  expect(await prisma.siteConsent.findUnique({ where: { siteId: two } })).toBeNull();
});

it("retrait : daté, historique complet, pages du site exclues du dataset", async () => {
  const id = await site("retire", true);
  const candidate = await prisma.aiTrainingCandidate.create({
    data: { sourceId: "page-x", sourceSiteId: id, sourceTenantId: "t", contentHash: "h", snapshot: {}, metadata: {}, consentTextVersion: CONSENT_TEXT_VERSION },
  });
  const dataset = await prisma.aiTrainingDataset.create({ data: { name: "test", purpose: CONSENT_PURPOSE } });
  const version = await prisma.aiTrainingDatasetVersion.create({ data: { datasetId: dataset.id, version: 1, itemCount: 1, items: { create: [{ candidateId: candidate.id }] } } });

  expect(await setSiteConsent(A.id, id, false, { actor: A.email, presentation: "retrait" })).toMatchObject({ ok: true, state: { granted: false } });
  const consent = await prisma.siteConsent.findUniqueOrThrow({ where: { siteId: id }, include: { events: { orderBy: { at: "asc" } } } });
  expect(consent.withdrawnAt).toBeInstanceOf(Date);
  expect(consent.events.map((e) => e.action)).toEqual(["GRANT", "WITHDRAW"]);
  expect(await prisma.aiTrainingCandidate.findUniqueOrThrow({ where: { id: candidate.id } })).toMatchObject({ status: "EXCLUDED", excludedReason: "consent-withdrawn" });
  expect(await prisma.aiTrainingDatasetVersion.findUniqueOrThrow({ where: { id: version.id } })).toMatchObject({ stale: true });
  // Retirer deux fois ne crée pas d'événement en double.
  await setSiteConsent(A.id, id, false, { actor: A.email, presentation: "retrait" });
  expect(await prisma.siteConsentEvent.count({ where: { siteId: id } })).toBe(2);
});

it("un vendeur ne peut rien changer pour le site d'un autre", async () => {
  const id = await site("pas-a-toi", true);
  expect(await setSiteConsent(B.id, id, false, { actor: "pirate", presentation: "retrait" })).toEqual({ ok: false, error: "Site introuvable" });
  expect(await prisma.siteConsent.findUniqueOrThrow({ where: { siteId: id } })).toMatchObject({ granted: true });
});
