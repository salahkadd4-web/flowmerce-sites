import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setSiteConsent } from "@/lib/ai/consent";
import { buildDatasetVersion, collectCandidates, personalDataFindings, processExports, requestExport } from "@/lib/ai/dataset";
import { prisma } from "@/lib/prisma";
import { createSiteForUser } from "@/lib/site-create";
import { resetDb } from "@/lib/test/db";

const A = { id: "user-ds-a", name: "A", email: "ds-a@test.local" };

async function site(subdomain: string, aiConsent: boolean) {
  const created = await createSiteForUser(A, { name: "Maison Lina", subdomain: `site-${subdomain}`, templateId: "lp-mode-femme-1", aiConsent, phone: "0555 12 34 56" });
  if (!created.ok) throw new Error(created.error);
  return created.siteId;
}

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

it("ne collecte que les pages des sites autorisés, nettoyées et classées, une fois par contenu", async () => {
  const allowed = await site("autorise", true);
  await site("refuse", false);
  expect(await collectCandidates()).toMatchObject({ collected: 1, skipped: 0 });
  const [candidate] = await prisma.aiTrainingCandidate.findMany();
  expect(candidate).toMatchObject({ sourceSiteId: allowed, sourceKind: "page" });
  expect(JSON.stringify(candidate.snapshot)).not.toMatch(/0555|Maison Lina/);
  expect(candidate.metadata).toMatchObject({ siteType: "LANDING", sector: "Mode femme", schemaVersion: 1 });
  expect(await collectCandidates()).toMatchObject({ collected: 0, skipped: 1 });
});

it("une version ne contient que des sites encore autorisés ; l'export est tracé et sans donnée personnelle", async () => {
  await site("un", true);
  await site("deux", true);
  await collectCandidates();
  const { versionId, itemCount } = await buildDatasetVersion("sites-v1");
  expect(itemCount).toBe(2);
  const requested = await requestExport(versionId, "equipe@flowmerce");
  if (!requested.ok) throw new Error(requested.error);
  const dir = await mkdtemp(path.join(tmpdir(), "ds-"));
  expect(await processExports(dir)).toEqual({ done: 1, failed: 0 });
  const job = await prisma.aiTrainingExport.findUniqueOrThrow({ where: { id: requested.exportId } });
  expect(job).toMatchObject({ status: "DONE", itemCount: 2 });
  const raw = await readFile(job.location!, "utf8");
  const lines = raw.trim().split("\n").map((line) => JSON.parse(line));
  expect(lines[0]).toMatchObject({ formatVersion: 1, metadata: { siteType: "LANDING" }, provenance: { consentTextVersion: expect.any(String) } });
  expect(raw).not.toContain(A.id);
  expect(raw).not.toMatch(/0555|@test|Maison Lina/);
  const actions = (await prisma.aiTrainingAuditLog.findMany()).map((log) => log.action);
  expect(actions).toEqual(expect.arrayContaining(["consent.grant", "candidate.collect", "version.build", "export.request", "export.done"]));
});

it("retrait après une version : version à régénérer, export refusé, la suivante exclut le site", async () => {
  const one = await site("un", true);
  await site("deux", true);
  await collectCandidates();
  const first = await buildDatasetVersion("sites-v1");
  await setSiteConsent(A.id, one, false, { actor: A.email, presentation: "retrait" });
  expect(await requestExport(first.versionId, "equipe")).toMatchObject({ ok: false });
  expect(await buildDatasetVersion("sites-v1")).toMatchObject({ version: 2, itemCount: 1 });
});

it("un export demandé avant un retrait n'exporte jamais le site retiré", async () => {
  const one = await site("un", true);
  await collectCandidates();
  const { versionId } = await buildDatasetVersion("sites-v1");
  const requested = await requestExport(versionId, "equipe");
  if (!requested.ok) throw new Error(requested.error);
  await setSiteConsent(A.id, one, false, { actor: A.email, presentation: "retrait" });
  expect(await processExports(await mkdtemp(path.join(tmpdir(), "ds-")))).toEqual({ done: 0, failed: 1 });
});

it("le dernier filet repère une coordonnée restée dans une copie", () => {
  expect(personalDataFindings({ root: { props: {} }, content: [{ type: "Text", props: { body: "écrivez à a@b.dz ou au 0555 12 34 56" } }] })).toEqual(["email", "téléphone"]);
});
