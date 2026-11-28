import { CONSENT_PURPOSE, CONSENT_TEXT_VERSION } from "@/lib/ai/consent-text";
import { listConsentsForUser, setTemplateConsent } from "@/lib/ai/consent";
import { saveCustomTemplate } from "@/lib/custom-templates";
import { prisma } from "@/lib/prisma";
import { createSiteForUser } from "@/lib/site-create";
import { resetDb } from "@/lib/test/db";
import { templateById } from "@/templates";

const A = { id: "user-consent-a", name: "A", email: "consent-a@test.local" };
const B = { id: "user-consent-b", name: "B", email: "consent-b@test.local" };
const PAGE = templateById("mode")!.data;

async function template(user: string, name: string, aiConsent?: boolean) {
  const saved = await saveCustomTemplate(user, name, "Mode", PAGE, { aiConsent, actor: "vendeur@test.local" });
  if (!saved.ok) throw new Error(saved.error);
  return saved.id;
}

beforeEach(async () => {
  await resetDb();
  await createSiteForUser(A, { name: "A", subdomain: "consent-a" });
  await createSiteForUser(B, { name: "B", subdomain: "consent-b" });
});
afterAll(() => prisma.$disconnect());

it("sans case cochée, aucun consentement : jamais implicite", async () => {
  const id = await template(A.id, "Sans accord");
  expect(await prisma.templateConsent.count({ where: { templateId: id } })).toBe(0);
  const [listed] = await listConsentsForUser(A.id);
  expect(listed.state).toEqual({ granted: false, grantedAt: null, withdrawnAt: null, textVersion: null });
});

it("accord donné à l'enregistrement : daté, version du texte et finalité tracées", async () => {
  const id = await template(A.id, "Avec accord", true);
  const consent = await prisma.templateConsent.findUniqueOrThrow({ where: { templateId: id }, include: { events: true } });
  expect(consent).toMatchObject({ granted: true, textVersion: CONSENT_TEXT_VERSION, purpose: CONSENT_PURPOSE, withdrawnAt: null });
  expect(consent.grantedAt).toBeInstanceOf(Date);
  expect(consent.events.map((e) => [e.action, e.actor])).toEqual([["GRANT", "vendeur@test.local"]]);
  expect(await prisma.aiTrainingAuditLog.count({ where: { action: "consent.grant", templateId: id } })).toBe(1);
});

it("consentement par modèle : en autoriser un ne touche pas les autres", async () => {
  const one = await template(A.id, "Un", true);
  const two = await template(A.id, "Deux");
  const states = Object.fromEntries((await listConsentsForUser(A.id)).map((t) => [t.id, t.state.granted]));
  expect(states).toEqual({ [one]: true, [two]: false });
});

it("retrait : daté, historique complet, modèle exclu des copies du dataset", async () => {
  const id = await template(A.id, "Retiré", true);
  const candidate = await prisma.aiTrainingCandidate.create({
    data: { sourceTemplateId: id, sourceTenantId: "t", contentHash: "h", snapshot: {}, metadata: {}, consentTextVersion: CONSENT_TEXT_VERSION },
  });
  const dataset = await prisma.aiTrainingDataset.create({ data: { name: "test", purpose: CONSENT_PURPOSE } });
  const version = await prisma.aiTrainingDatasetVersion.create({ data: { datasetId: dataset.id, version: 1, itemCount: 1, items: { create: [{ candidateId: candidate.id }] } } });

  expect(await setTemplateConsent(A.id, id, false, "vendeur@test.local")).toMatchObject({ ok: true, state: { granted: false } });
  const consent = await prisma.templateConsent.findUniqueOrThrow({ where: { templateId: id }, include: { events: { orderBy: { at: "asc" } } } });
  expect(consent.withdrawnAt).toBeInstanceOf(Date);
  expect(consent.events.map((e) => e.action)).toEqual(["GRANT", "WITHDRAW"]);
  expect(await prisma.aiTrainingCandidate.findUniqueOrThrow({ where: { id: candidate.id } })).toMatchObject({ status: "EXCLUDED", excludedReason: "consent-withdrawn" });
  expect(await prisma.aiTrainingDatasetVersion.findUniqueOrThrow({ where: { id: version.id } })).toMatchObject({ stale: true });
});

it("redonner l'accord après un retrait est permis et tracé ; répéter le même état ne crée pas d'événement", async () => {
  const id = await template(A.id, "Va-et-vient", true);
  await setTemplateConsent(A.id, id, true, "v");
  await setTemplateConsent(A.id, id, false, "v");
  await setTemplateConsent(A.id, id, true, "v");
  const events = await prisma.templateConsentEvent.findMany({ where: { templateId: id }, orderBy: { at: "asc" } });
  expect(events.map((e) => e.action)).toEqual(["GRANT", "WITHDRAW", "GRANT"]);
});

it("un vendeur ne peut pas consentir pour le modèle d'un autre", async () => {
  const id = await template(A.id, "Pas à toi");
  expect(await setTemplateConsent(B.id, id, true, "pirate")).toEqual({ ok: false, error: "Modèle introuvable" });
  expect(await prisma.templateConsent.count()).toBe(0);
});
