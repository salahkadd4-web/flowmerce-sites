import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTemplateConsent } from "@/lib/ai/consent";
import { buildDatasetVersion, collectCandidates, personalDataFindings, processExports, requestExport } from "@/lib/ai/dataset";
import { saveCustomTemplate } from "@/lib/custom-templates";
import { prisma } from "@/lib/prisma";
import { createSiteForUser } from "@/lib/site-create";
import { resetDb } from "@/lib/test/db";
import { templateById } from "@/templates";

const A = { id: "user-ds-a", name: "A", email: "ds-a@test.local" };

function page(phoneInFooter: string) {
  const data = structuredClone(templateById("mode")!.data) as { content: { type: string; props: Record<string, unknown> }[] };
  for (const block of data.content) if (block.type === "Footer") Object.assign(block.props, { phone: phoneInFooter, shopName: "Maison Lina", email: "lina@test.dz" });
  return data;
}

async function template(name: string, consent: boolean) {
  const saved = await saveCustomTemplate(A.id, name, "Mode femme", page("0555 12 34 56"), { aiConsent: consent, actor: A.email, siteType: "LANDING" });
  if (!saved.ok) throw new Error(saved.error);
  return saved.id;
}

beforeEach(async () => {
  await resetDb();
  await createSiteForUser(A, { name: "A", subdomain: "ds-a" });
});
afterAll(() => prisma.$disconnect());

it("ne collecte que les modèles autorisés, nettoyés et classés, une fois par contenu", async () => {
  const allowed = await template("Autorisé", true);
  await template("Refusé", false);
  expect(await collectCandidates()).toMatchObject({ collected: 1, skipped: 0 });
  const [candidate] = await prisma.aiTrainingCandidate.findMany();
  expect(candidate.sourceTemplateId).toBe(allowed);
  const text = JSON.stringify(candidate.snapshot);
  expect(text).not.toMatch(/0555|lina@|Maison Lina/);
  expect(candidate.metadata).toMatchObject({ siteType: "LANDING", sector: "Mode femme", schemaVersion: 1 });
  expect(await collectCandidates()).toMatchObject({ collected: 0, skipped: 1 });
});

it("une version ne contient que des modèles encore autorisés ; l'export est tracé et sans donnée personnelle", async () => {
  await template("Un", true);
  await template("Deux", true);
  await collectCandidates();
  const { versionId, itemCount } = await buildDatasetVersion("sites-v1");
  expect(itemCount).toBe(2);
  const requested = await requestExport(versionId, "equipe@flowmerce");
  if (!requested.ok) throw new Error(requested.error);
  const dir = await mkdtemp(path.join(tmpdir(), "ds-"));
  expect(await processExports(dir)).toEqual({ done: 1, failed: 0 });
  const job = await prisma.aiTrainingExport.findUniqueOrThrow({ where: { id: requested.exportId } });
  expect(job).toMatchObject({ status: "DONE", itemCount: 2 });
  const lines = (await readFile(job.location!, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
  expect(lines).toHaveLength(2);
  expect(lines[0]).toMatchObject({ formatVersion: 1, metadata: { siteType: "LANDING" }, provenance: { consentTextVersion: expect.any(String) } });
  // Ni identifiant de vendeur ni de modèle en clair dans le fichier.
  const raw = await readFile(job.location!, "utf8");
  expect(raw).not.toContain(A.id);
  expect(raw).not.toMatch(/0555|@test/);
  const actions = (await prisma.aiTrainingAuditLog.findMany({ orderBy: { at: "asc" } })).map((log) => log.action);
  expect(actions).toEqual(expect.arrayContaining(["consent.grant", "candidate.collect", "version.build", "export.request", "export.done"]));
});

it("retrait après une version : la version est à régénérer, son export est refusé, la suivante l'exclut", async () => {
  const one = await template("Un", true);
  await template("Deux", true);
  await collectCandidates();
  const first = await buildDatasetVersion("sites-v1");
  await setTemplateConsent(A.id, one, false, A.email);
  expect(await requestExport(first.versionId, "equipe")).toMatchObject({ ok: false });
  const second = await buildDatasetVersion("sites-v1");
  expect(second).toMatchObject({ version: 2, itemCount: 1 });
});

it("un export demandé avant un retrait n'exporte jamais le modèle retiré", async () => {
  const one = await template("Un", true);
  await collectCandidates();
  const { versionId } = await buildDatasetVersion("sites-v1");
  const requested = await requestExport(versionId, "equipe");
  if (!requested.ok) throw new Error(requested.error);
  await setTemplateConsent(A.id, one, false, A.email);
  const dir = await mkdtemp(path.join(tmpdir(), "ds-"));
  expect(await processExports(dir)).toEqual({ done: 0, failed: 1 });
  expect(await prisma.aiTrainingExport.findUniqueOrThrow({ where: { id: requested.exportId } })).toMatchObject({ status: "FAILED" });
});

it("le dernier filet repère une coordonnée restée dans une copie", () => {
  expect(personalDataFindings({ root: { props: {} }, content: [{ type: "Text", props: { body: "écrivez à a@b.dz ou au 0555 12 34 56" } }] })).toEqual(["email", "téléphone"]);
  expect(personalDataFindings({ root: { props: {} }, content: [] })).toEqual([]);
});
