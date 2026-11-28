-- Plateforme (2026-11-28) : catégories, modèles personnels complets, consentement IA
-- par modèle et tables du dataset IA. Uniquement des ajouts : aucune donnée modifiée.

-- CreateEnum
CREATE TYPE "ConsentAction" AS ENUM ('GRANT', 'WITHDRAW');

-- CreateEnum
CREATE TYPE "AiCandidateStatus" AS ENUM ('ELIGIBLE', 'EXCLUDED');

-- CreateEnum
CREATE TYPE "AiExportStatus" AS ENUM ('QUEUED', 'RUNNING', 'DONE', 'FAILED');

-- AlterTable
ALTER TABLE "CustomTemplate" ADD COLUMN     "description" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "siteType" "SiteType" NOT NULL DEFAULT 'LANDING',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "parentId" TEXT,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TemplateConsent" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "granted" BOOLEAN NOT NULL DEFAULT false,
    "grantedAt" TIMESTAMP(3),
    "withdrawnAt" TIMESTAMP(3),
    "textVersion" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TemplateConsent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TemplateConsentEvent" (
    "id" TEXT NOT NULL,
    "consentId" TEXT,
    "tenantId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "action" "ConsentAction" NOT NULL,
    "textVersion" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TemplateConsentEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiTrainingCandidate" (
    "id" TEXT NOT NULL,
    "sourceTemplateId" TEXT NOT NULL,
    "sourceTenantId" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "metadata" JSONB NOT NULL,
    "consentTextVersion" TEXT NOT NULL,
    "status" "AiCandidateStatus" NOT NULL DEFAULT 'ELIGIBLE',
    "excludedAt" TIMESTAMP(3),
    "excludedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiTrainingCandidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiTrainingDataset" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiTrainingDataset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiTrainingDatasetVersion" (
    "id" TEXT NOT NULL,
    "datasetId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "itemCount" INTEGER NOT NULL,
    "stale" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiTrainingDatasetVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiTrainingDatasetItem" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,

    CONSTRAINT "AiTrainingDatasetItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiTrainingExport" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "status" "AiExportStatus" NOT NULL DEFAULT 'QUEUED',
    "itemCount" INTEGER NOT NULL DEFAULT 0,
    "location" TEXT,
    "error" TEXT,
    "requestedBy" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "AiTrainingExport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiTrainingAuditLog" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "tenantId" TEXT,
    "templateId" TEXT,
    "candidateId" TEXT,
    "versionId" TEXT,
    "exportId" TEXT,
    "detail" JSONB,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiTrainingAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_CategoryToProduct" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_CategoryToProduct_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "Category_tenantId_parentId_idx" ON "Category"("tenantId", "parentId");

-- CreateIndex
CREATE UNIQUE INDEX "Category_tenantId_slug_key" ON "Category"("tenantId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "TemplateConsent_templateId_key" ON "TemplateConsent"("templateId");

-- CreateIndex
CREATE INDEX "TemplateConsent_tenantId_idx" ON "TemplateConsent"("tenantId");

-- CreateIndex
CREATE INDEX "TemplateConsent_granted_idx" ON "TemplateConsent"("granted");

-- CreateIndex
CREATE INDEX "TemplateConsentEvent_tenantId_at_idx" ON "TemplateConsentEvent"("tenantId", "at");

-- CreateIndex
CREATE INDEX "TemplateConsentEvent_templateId_at_idx" ON "TemplateConsentEvent"("templateId", "at");

-- CreateIndex
CREATE INDEX "AiTrainingCandidate_status_idx" ON "AiTrainingCandidate"("status");

-- CreateIndex
CREATE INDEX "AiTrainingCandidate_sourceTenantId_idx" ON "AiTrainingCandidate"("sourceTenantId");

-- CreateIndex
CREATE UNIQUE INDEX "AiTrainingCandidate_sourceTemplateId_contentHash_key" ON "AiTrainingCandidate"("sourceTemplateId", "contentHash");

-- CreateIndex
CREATE UNIQUE INDEX "AiTrainingDataset_name_key" ON "AiTrainingDataset"("name");

-- CreateIndex
CREATE UNIQUE INDEX "AiTrainingDatasetVersion_datasetId_version_key" ON "AiTrainingDatasetVersion"("datasetId", "version");

-- CreateIndex
CREATE INDEX "AiTrainingDatasetItem_candidateId_idx" ON "AiTrainingDatasetItem"("candidateId");

-- CreateIndex
CREATE UNIQUE INDEX "AiTrainingDatasetItem_versionId_candidateId_key" ON "AiTrainingDatasetItem"("versionId", "candidateId");

-- CreateIndex
CREATE INDEX "AiTrainingExport_status_idx" ON "AiTrainingExport"("status");

-- CreateIndex
CREATE INDEX "AiTrainingAuditLog_action_at_idx" ON "AiTrainingAuditLog"("action", "at");

-- CreateIndex
CREATE INDEX "AiTrainingAuditLog_templateId_idx" ON "AiTrainingAuditLog"("templateId");

-- CreateIndex
CREATE INDEX "_CategoryToProduct_B_index" ON "_CategoryToProduct"("B");

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplateConsent" ADD CONSTRAINT "TemplateConsent_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "CustomTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplateConsentEvent" ADD CONSTRAINT "TemplateConsentEvent_consentId_fkey" FOREIGN KEY ("consentId") REFERENCES "TemplateConsent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiTrainingDatasetVersion" ADD CONSTRAINT "AiTrainingDatasetVersion_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "AiTrainingDataset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiTrainingDatasetItem" ADD CONSTRAINT "AiTrainingDatasetItem_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "AiTrainingDatasetVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiTrainingDatasetItem" ADD CONSTRAINT "AiTrainingDatasetItem_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "AiTrainingCandidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiTrainingExport" ADD CONSTRAINT "AiTrainingExport_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "AiTrainingDatasetVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CategoryToProduct" ADD CONSTRAINT "_CategoryToProduct_A_fkey" FOREIGN KEY ("A") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CategoryToProduct" ADD CONSTRAINT "_CategoryToProduct_B_fkey" FOREIGN KEY ("B") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

