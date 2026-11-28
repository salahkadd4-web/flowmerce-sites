-- Consentement IA par site (case du formulaire de création), à la place du
-- consentement par modèle. Uniquement des ajouts : les tables TemplateConsent restent.

-- AlterTable
ALTER TABLE "AiTrainingCandidate" ADD COLUMN     "sourceKind" TEXT NOT NULL DEFAULT 'page',
ADD COLUMN     "sourceSiteId" TEXT;

-- CreateTable
CREATE TABLE "SiteConsent" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "granted" BOOLEAN NOT NULL DEFAULT false,
    "grantedAt" TIMESTAMP(3),
    "withdrawnAt" TIMESTAMP(3),
    "textVersion" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "templateRef" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteConsent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteConsentEvent" (
    "id" TEXT NOT NULL,
    "consentId" TEXT,
    "tenantId" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "action" "ConsentAction" NOT NULL,
    "textVersion" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteConsentEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SiteConsent_siteId_key" ON "SiteConsent"("siteId");

-- CreateIndex
CREATE INDEX "SiteConsent_tenantId_idx" ON "SiteConsent"("tenantId");

-- CreateIndex
CREATE INDEX "SiteConsent_granted_idx" ON "SiteConsent"("granted");

-- CreateIndex
CREATE INDEX "SiteConsentEvent_tenantId_at_idx" ON "SiteConsentEvent"("tenantId", "at");

-- CreateIndex
CREATE INDEX "SiteConsentEvent_siteId_at_idx" ON "SiteConsentEvent"("siteId", "at");

-- CreateIndex
CREATE INDEX "AiTrainingCandidate_sourceSiteId_idx" ON "AiTrainingCandidate"("sourceSiteId");

-- AddForeignKey
ALTER TABLE "SiteConsent" ADD CONSTRAINT "SiteConsent_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteConsentEvent" ADD CONSTRAINT "SiteConsentEvent_consentId_fkey" FOREIGN KEY ("consentId") REFERENCES "SiteConsent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

