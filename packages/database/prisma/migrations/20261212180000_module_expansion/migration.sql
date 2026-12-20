-- Document versioning / expiry
ALTER TABLE "Document" ADD COLUMN IF NOT EXISTS "title" TEXT;
ALTER TABLE "Document" ADD COLUMN IF NOT EXISTS "parentDocumentId" TEXT;
ALTER TABLE "Document" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "Document_expiresAt_idx" ON "Document"("expiresAt");
CREATE INDEX IF NOT EXISTS "Document_parentDocumentId_idx" ON "Document"("parentDocumentId");

-- Oil lab
CREATE TABLE IF NOT EXISTS "OilSample" (
    "id" TEXT NOT NULL,
    "sampleNo" TEXT NOT NULL,
    "customerId" TEXT,
    "siteName" TEXT,
    "equipmentId" TEXT,
    "transformerTag" TEXT,
    "assetName" TEXT,
    "collectedAt" TIMESTAMP(3) NOT NULL,
    "collectedBy" TEXT,
    "chainOfCustody" JSONB,
    "status" TEXT NOT NULL DEFAULT 'COLLECTED',
    "location" TEXT,
    "notes" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OilSample_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "OilSample_sampleNo_key" ON "OilSample"("sampleNo");
CREATE INDEX IF NOT EXISTS "OilSample_customerId_idx" ON "OilSample"("customerId");
CREATE INDEX IF NOT EXISTS "OilSample_status_idx" ON "OilSample"("status");
CREATE INDEX IF NOT EXISTS "OilSample_collectedAt_idx" ON "OilSample"("collectedAt");
CREATE INDEX IF NOT EXISTS "OilSample_transformerTag_idx" ON "OilSample"("transformerTag");

CREATE TABLE IF NOT EXISTS "OilTestResult" (
    "id" TEXT NOT NULL,
    "sampleId" TEXT NOT NULL,
    "testType" TEXT NOT NULL,
    "testedAt" TIMESTAMP(3),
    "results" JSONB,
    "aiInterpretation" TEXT,
    "engineerApproved" BOOLEAN NOT NULL DEFAULT false,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OilTestResult_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "OilTestResult_sampleId_idx" ON "OilTestResult"("sampleId");
CREATE INDEX IF NOT EXISTS "OilTestResult_testType_idx" ON "OilTestResult"("testType");

-- Price lists
CREATE TABLE IF NOT EXISTS "PriceList" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "validFrom" TIMESTAMP(3),
    "validTo" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PriceList_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PriceList_code_key" ON "PriceList"("code");

CREATE TABLE IF NOT EXISTS "PriceListItem" (
    "id" TEXT NOT NULL,
    "priceListId" TEXT NOT NULL,
    "productId" TEXT,
    "sku" TEXT,
    "description" TEXT,
    "unitPrice" DECIMAL(14,2) NOT NULL,
    "minQty" DECIMAL(14,3) NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PriceListItem_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "PriceListItem_priceListId_idx" ON "PriceListItem"("priceListId");
CREATE INDEX IF NOT EXISTS "PriceListItem_productId_idx" ON "PriceListItem"("productId");

-- Site locations + export
CREATE TABLE IF NOT EXISTS "SiteLocation" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" TEXT,
    "city" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SiteLocation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "SiteLocation_code_key" ON "SiteLocation"("code");

CREATE TABLE IF NOT EXISTS "ExportOrder" (
    "id" TEXT NOT NULL,
    "exportNo" TEXT NOT NULL,
    "salesOrderId" TEXT,
    "customerId" TEXT,
    "destinationCountry" TEXT,
    "incoterm" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "fxRate" DECIMAL(14,6),
    "shippingStatus" TEXT NOT NULL DEFAULT 'DRAFT',
    "siteLocationId" TEXT,
    "documentsJson" JSONB,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ExportOrder_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ExportOrder_exportNo_key" ON "ExportOrder"("exportNo");
CREATE INDEX IF NOT EXISTS "ExportOrder_customerId_idx" ON "ExportOrder"("customerId");
CREATE INDEX IF NOT EXISTS "ExportOrder_shippingStatus_idx" ON "ExportOrder"("shippingStatus");

CREATE TABLE IF NOT EXISTS "EmdLedger" (
    "id" TEXT NOT NULL,
    "entryNo" TEXT NOT NULL,
    "customerId" TEXT,
    "tenderId" TEXT,
    "amount" DECIMAL(14,2) NOT NULL,
    "entryType" TEXT NOT NULL,
    "reference" TEXT,
    "entryDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EmdLedger_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "EmdLedger_entryNo_key" ON "EmdLedger"("entryNo");
CREATE INDEX IF NOT EXISTS "EmdLedger_customerId_idx" ON "EmdLedger"("customerId");
CREATE INDEX IF NOT EXISTS "EmdLedger_tenderId_idx" ON "EmdLedger"("tenderId");
CREATE INDEX IF NOT EXISTS "EmdLedger_entryType_idx" ON "EmdLedger"("entryType");

DO $$ BEGIN
  ALTER TABLE "OilSample" ADD CONSTRAINT "OilSample_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "OilTestResult" ADD CONSTRAINT "OilTestResult_sampleId_fkey" FOREIGN KEY ("sampleId") REFERENCES "OilSample"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "PriceListItem" ADD CONSTRAINT "PriceListItem_priceListId_fkey" FOREIGN KEY ("priceListId") REFERENCES "PriceList"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "ExportOrder" ADD CONSTRAINT "ExportOrder_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "ExportOrder" ADD CONSTRAINT "ExportOrder_siteLocationId_fkey" FOREIGN KEY ("siteLocationId") REFERENCES "SiteLocation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "EmdLedger" ADD CONSTRAINT "EmdLedger_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
