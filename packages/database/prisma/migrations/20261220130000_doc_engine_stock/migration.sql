-- AlterTable
ALTER TABLE "JournalEntry" ADD COLUMN     "docId" TEXT,
ADD COLUMN     "docNo" TEXT,
ADD COLUMN     "docType" TEXT,
ADD COLUMN     "reversalOfId" TEXT;

-- AlterTable
ALTER TABLE "JournalLine" ADD COLUMN     "costCentre" TEXT,
ADD COLUMN     "machineId" TEXT,
ADD COLUMN     "partyId" TEXT,
ADD COLUMN     "partyType" TEXT;

-- AlterTable
ALTER TABLE "LedgerAccount" ADD COLUMN     "systemKey" TEXT;

-- CreateTable
CREATE TABLE "Doc" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "docType" TEXT NOT NULL,
    "docNo" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "revisionOfId" TEXT,
    "docDate" DATE NOT NULL,
    "fyCode" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "stage" TEXT,
    "convertState" TEXT NOT NULL DEFAULT 'NONE',
    "kind" TEXT,
    "customerId" TEXT,
    "vendorId" TEXT,
    "siteId" TEXT,
    "machineId" TEXT,
    "warehouseId" TEXT,
    "toWarehouseId" TEXT,
    "partyName" TEXT,
    "partyGstin" TEXT,
    "billingAddress" TEXT,
    "shippingAddress" TEXT,
    "placeOfSupply" TEXT,
    "isInterState" BOOLEAN NOT NULL DEFAULT false,
    "reverseCharge" BOOLEAN NOT NULL DEFAULT false,
    "refNo" TEXT,
    "refDate" DATE,
    "dueDate" DATE,
    "validUntil" DATE,
    "subject" TEXT,
    "terms" TEXT,
    "notes" TEXT,
    "subtotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "discountTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "taxableTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "cgstTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "sgstTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "igstTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "taxTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "roundOff" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "grandTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "adjustedTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "balanceDue" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "tdsAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "data" JSONB,
    "irn" TEXT,
    "irnAckNo" TEXT,
    "irnAckDate" TIMESTAMP(3),
    "signedQr" TEXT,
    "ewbNo" TEXT,
    "ewbValidUpto" TIMESTAMP(3),
    "isAiDrafted" BOOLEAN NOT NULL DEFAULT false,
    "cancelReason" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "cancelledById" TEXT,
    "submittedAt" TIMESTAMP(3),
    "submittedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvedById" TEXT,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Doc_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocLine" (
    "id" TEXT NOT NULL,
    "docId" TEXT NOT NULL,
    "lineNo" INTEGER NOT NULL,
    "itemId" TEXT,
    "description" TEXT NOT NULL,
    "hsn" TEXT,
    "uom" TEXT,
    "qty" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "rate" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "discountPct" DECIMAL(6,2) NOT NULL DEFAULT 0,
    "taxRatePct" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "taxable" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "cgst" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "sgst" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "igst" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "sourceLineId" TEXT,
    "machineId" TEXT,
    "warehouseId" TEXT,
    "batchNo" TEXT,
    "serialNo" TEXT,
    "data" JSONB,

    CONSTRAINT "DocLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockMove" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "moveDate" DATE NOT NULL,
    "docId" TEXT,
    "docType" TEXT,
    "docNo" TEXT,
    "qtyIn" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "qtyOut" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "rate" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "value" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "batchNo" TEXT,
    "serialNo" TEXT,
    "balanceQty" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMove_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockBalance" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "qty" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "value" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "reservedQty" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockBalance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Doc_companyId_docType_status_idx" ON "Doc"("companyId", "docType", "status");

-- CreateIndex
CREATE INDEX "Doc_companyId_docType_docDate_idx" ON "Doc"("companyId", "docType", "docDate");

-- CreateIndex
CREATE INDEX "Doc_customerId_idx" ON "Doc"("customerId");

-- CreateIndex
CREATE INDEX "Doc_vendorId_idx" ON "Doc"("vendorId");

-- CreateIndex
CREATE INDEX "Doc_machineId_idx" ON "Doc"("machineId");

-- CreateIndex
CREATE UNIQUE INDEX "Doc_companyId_docType_docNo_revision_key" ON "Doc"("companyId", "docType", "docNo", "revision");

-- CreateIndex
CREATE INDEX "DocLine_docId_idx" ON "DocLine"("docId");

-- CreateIndex
CREATE INDEX "DocLine_sourceLineId_idx" ON "DocLine"("sourceLineId");

-- CreateIndex
CREATE INDEX "DocLine_itemId_idx" ON "DocLine"("itemId");

-- CreateIndex
CREATE INDEX "StockMove_companyId_itemId_warehouseId_moveDate_idx" ON "StockMove"("companyId", "itemId", "warehouseId", "moveDate");

-- CreateIndex
CREATE INDEX "StockMove_docId_idx" ON "StockMove"("docId");

-- CreateIndex
CREATE UNIQUE INDEX "StockBalance_companyId_itemId_warehouseId_key" ON "StockBalance"("companyId", "itemId", "warehouseId");

-- CreateIndex
CREATE INDEX "JournalLine_partyType_partyId_idx" ON "JournalLine"("partyType", "partyId");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerAccount_systemKey_key" ON "LedgerAccount"("systemKey");

-- AddForeignKey
ALTER TABLE "Doc" ADD CONSTRAINT "Doc_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Doc" ADD CONSTRAINT "Doc_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Doc" ADD CONSTRAINT "Doc_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Doc" ADD CONSTRAINT "Doc_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "CustomerSite"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Doc" ADD CONSTRAINT "Doc_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "RentalEquipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocLine" ADD CONSTRAINT "DocLine_docId_fkey" FOREIGN KEY ("docId") REFERENCES "Doc"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocLine" ADD CONSTRAINT "DocLine_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocLine" ADD CONSTRAINT "DocLine_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "RentalEquipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMove" ADD CONSTRAINT "StockMove_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMove" ADD CONSTRAINT "StockMove_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMove" ADD CONSTRAINT "StockMove_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockBalance" ADD CONSTRAINT "StockBalance_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockBalance" ADD CONSTRAINT "StockBalance_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockBalance" ADD CONSTRAINT "StockBalance_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

