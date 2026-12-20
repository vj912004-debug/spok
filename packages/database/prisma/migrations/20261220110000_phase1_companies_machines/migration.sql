-- AlterTable
ALTER TABLE "AmcContract" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "AuditLog" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "CommercialContract" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "CommissioningReport" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "DispatchChallan" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "EmdLedger" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "ExportOrder" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "FinishedGoodsReceipt" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "GateInward" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "GoodsReceipt" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "JobCard" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "JournalEntry" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "MachineEvent" ADD COLUMN     "amount" DECIMAL(14,2),
ADD COLUMN     "amountKind" TEXT,
ADD COLUMN     "docNo" TEXT;

-- AlterTable
ALTER TABLE "MaterialIssue" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "OilSample" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "ProductionOrder" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "ProformaInvoice" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "PurchaseOrder" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "PurchaseRequisition" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "QualityInspection" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "Quotation" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "RentalAgreement" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "RentalBooking" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "RentalEquipment" ADD COLUMN     "capacityLph" INTEGER,
ADD COLUMN     "installedAt" TIMESTAMP(3),
ADD COLUMN     "warehouseId" TEXT,
ADD COLUMN     "yearOfMfg" INTEGER;

-- AlterTable
ALTER TABLE "RentalSettlement" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "RequestForQuotation" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "ReturnReceipt" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "SalesOrder" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "ServiceRequest" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "StockTransaction" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "SupplierBill" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "Tender" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "VendorQuotation" ADD COLUMN     "companyId" TEXT;

-- AlterTable
ALTER TABLE "Warehouse" ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'MAIN',
ADD COLUMN     "vanEngineerId" TEXT;

-- AlterTable
ALTER TABLE "WorkOrder" ADD COLUMN     "companyId" TEXT;

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "legalName" TEXT NOT NULL,
    "tradeName" TEXT,
    "gstin" TEXT NOT NULL,
    "pan" TEXT NOT NULL,
    "cin" TEXT,
    "stateCode" TEXT NOT NULL,
    "stateName" TEXT NOT NULL,
    "addressLine1" TEXT NOT NULL,
    "addressLine2" TEXT,
    "city" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "logoPath" TEXT,
    "bankName" TEXT,
    "bankAccountNo" TEXT,
    "bankIfsc" TEXT,
    "bankBranch" TEXT,
    "einvoiceApplicable" BOOLEAN NOT NULL DEFAULT false,
    "letterheadFooter" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialYear" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "isClosed" BOOLEAN NOT NULL DEFAULT false,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancialYear_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserCompany" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserCompany_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocSeries" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "fyId" TEXT NOT NULL,
    "docType" TEXT NOT NULL,
    "prefix" TEXT NOT NULL,
    "pattern" TEXT NOT NULL DEFAULT '{CO}/{PREFIX}/{FY}/{SEQ}',
    "padding" INTEGER NOT NULL DEFAULT 4,
    "lastValue" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocSeries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentLink" (
    "id" TEXT NOT NULL,
    "companyId" TEXT,
    "parentType" TEXT NOT NULL,
    "parentId" TEXT NOT NULL,
    "parentNo" TEXT,
    "childType" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "childNo" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TermsTemplate" (
    "id" TEXT NOT NULL,
    "companyId" TEXT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "docType" TEXT,
    "body" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TermsTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Company_code_key" ON "Company"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Company_gstin_key" ON "Company"("gstin");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialYear_companyId_code_key" ON "FinancialYear"("companyId", "code");

-- CreateIndex
CREATE INDEX "UserCompany_companyId_idx" ON "UserCompany"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "UserCompany_userId_companyId_key" ON "UserCompany"("userId", "companyId");

-- CreateIndex
CREATE UNIQUE INDEX "DocSeries_companyId_docType_fyId_key" ON "DocSeries"("companyId", "docType", "fyId");

-- CreateIndex
CREATE INDEX "DocumentLink_parentType_parentId_idx" ON "DocumentLink"("parentType", "parentId");

-- CreateIndex
CREATE INDEX "DocumentLink_childType_childId_idx" ON "DocumentLink"("childType", "childId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentLink_parentType_parentId_childType_childId_key" ON "DocumentLink"("parentType", "parentId", "childType", "childId");

-- CreateIndex
CREATE UNIQUE INDEX "TermsTemplate_code_key" ON "TermsTemplate"("code");

-- CreateIndex
CREATE INDEX "TermsTemplate_docType_idx" ON "TermsTemplate"("docType");

-- CreateIndex
CREATE INDEX "AmcContract_companyId_idx" ON "AmcContract"("companyId");

-- CreateIndex
CREATE INDEX "AuditLog_companyId_createdAt_idx" ON "AuditLog"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "CommercialContract_companyId_idx" ON "CommercialContract"("companyId");

-- CreateIndex
CREATE INDEX "CommissioningReport_companyId_idx" ON "CommissioningReport"("companyId");

-- CreateIndex
CREATE INDEX "DispatchChallan_companyId_idx" ON "DispatchChallan"("companyId");

-- CreateIndex
CREATE INDEX "EmdLedger_companyId_idx" ON "EmdLedger"("companyId");

-- CreateIndex
CREATE INDEX "Expense_companyId_idx" ON "Expense"("companyId");

-- CreateIndex
CREATE INDEX "ExportOrder_companyId_idx" ON "ExportOrder"("companyId");

-- CreateIndex
CREATE INDEX "FinishedGoodsReceipt_companyId_idx" ON "FinishedGoodsReceipt"("companyId");

-- CreateIndex
CREATE INDEX "GateInward_companyId_idx" ON "GateInward"("companyId");

-- CreateIndex
CREATE INDEX "GoodsReceipt_companyId_idx" ON "GoodsReceipt"("companyId");

-- CreateIndex
CREATE INDEX "Invoice_companyId_idx" ON "Invoice"("companyId");

-- CreateIndex
CREATE INDEX "JobCard_companyId_idx" ON "JobCard"("companyId");

-- CreateIndex
CREATE INDEX "JournalEntry_companyId_idx" ON "JournalEntry"("companyId");

-- CreateIndex
CREATE INDEX "Lead_companyId_idx" ON "Lead"("companyId");

-- CreateIndex
CREATE INDEX "MaterialIssue_companyId_idx" ON "MaterialIssue"("companyId");

-- CreateIndex
CREATE INDEX "OilSample_companyId_idx" ON "OilSample"("companyId");

-- CreateIndex
CREATE INDEX "Payment_companyId_idx" ON "Payment"("companyId");

-- CreateIndex
CREATE INDEX "ProductionOrder_companyId_idx" ON "ProductionOrder"("companyId");

-- CreateIndex
CREATE INDEX "ProformaInvoice_companyId_idx" ON "ProformaInvoice"("companyId");

-- CreateIndex
CREATE INDEX "PurchaseOrder_companyId_idx" ON "PurchaseOrder"("companyId");

-- CreateIndex
CREATE INDEX "PurchaseRequisition_companyId_idx" ON "PurchaseRequisition"("companyId");

-- CreateIndex
CREATE INDEX "QualityInspection_companyId_idx" ON "QualityInspection"("companyId");

-- CreateIndex
CREATE INDEX "Quotation_companyId_idx" ON "Quotation"("companyId");

-- CreateIndex
CREATE INDEX "RentalAgreement_companyId_idx" ON "RentalAgreement"("companyId");

-- CreateIndex
CREATE INDEX "RentalBooking_companyId_idx" ON "RentalBooking"("companyId");

-- CreateIndex
CREATE INDEX "RentalEquipment_warehouseId_idx" ON "RentalEquipment"("warehouseId");

-- CreateIndex
CREATE INDEX "RentalSettlement_companyId_idx" ON "RentalSettlement"("companyId");

-- CreateIndex
CREATE INDEX "RequestForQuotation_companyId_idx" ON "RequestForQuotation"("companyId");

-- CreateIndex
CREATE INDEX "ReturnReceipt_companyId_idx" ON "ReturnReceipt"("companyId");

-- CreateIndex
CREATE INDEX "SalesOrder_companyId_idx" ON "SalesOrder"("companyId");

-- CreateIndex
CREATE INDEX "ServiceRequest_companyId_idx" ON "ServiceRequest"("companyId");

-- CreateIndex
CREATE INDEX "StockTransaction_companyId_idx" ON "StockTransaction"("companyId");

-- CreateIndex
CREATE INDEX "SupplierBill_companyId_idx" ON "SupplierBill"("companyId");

-- CreateIndex
CREATE INDEX "Tender_companyId_idx" ON "Tender"("companyId");

-- CreateIndex
CREATE INDEX "VendorQuotation_companyId_idx" ON "VendorQuotation"("companyId");

-- CreateIndex
CREATE INDEX "WorkOrder_companyId_idx" ON "WorkOrder"("companyId");

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesOrder" ADD CONSTRAINT "SalesOrder_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseRequisition" ADD CONSTRAINT "PurchaseRequisition_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RequestForQuotation" ADD CONSTRAINT "RequestForQuotation_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VendorQuotation" ADD CONSTRAINT "VendorQuotation_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Warehouse" ADD CONSTRAINT "Warehouse_vanEngineerId_fkey" FOREIGN KEY ("vanEngineerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransaction" ADD CONSTRAINT "StockTransaction_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductionOrder" ADD CONSTRAINT "ProductionOrder_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkOrder" ADD CONSTRAINT "WorkOrder_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QualityInspection" ADD CONSTRAINT "QualityInspection_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RentalEquipment" ADD CONSTRAINT "RentalEquipment_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RentalBooking" ADD CONSTRAINT "RentalBooking_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RentalSettlement" ADD CONSTRAINT "RentalSettlement_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RentalAgreement" ADD CONSTRAINT "RentalAgreement_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceRequest" ADD CONSTRAINT "ServiceRequest_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobCard" ADD CONSTRAINT "JobCard_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AmcContract" ADD CONSTRAINT "AmcContract_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProformaInvoice" ADD CONSTRAINT "ProformaInvoice_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialContract" ADD CONSTRAINT "CommercialContract_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DispatchChallan" ADD CONSTRAINT "DispatchChallan_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialIssue" ADD CONSTRAINT "MaterialIssue_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinishedGoodsReceipt" ADD CONSTRAINT "FinishedGoodsReceipt_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tender" ADD CONSTRAINT "Tender_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissioningReport" ADD CONSTRAINT "CommissioningReport_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OilSample" ADD CONSTRAINT "OilSample_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExportOrder" ADD CONSTRAINT "ExportOrder_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmdLedger" ADD CONSTRAINT "EmdLedger_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GateInward" ADD CONSTRAINT "GateInward_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReturnReceipt" ADD CONSTRAINT "ReturnReceipt_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierBill" ADD CONSTRAINT "SupplierBill_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialYear" ADD CONSTRAINT "FinancialYear_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCompany" ADD CONSTRAINT "UserCompany_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCompany" ADD CONSTRAINT "UserCompany_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocSeries" ADD CONSTRAINT "DocSeries_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocSeries" ADD CONSTRAINT "DocSeries_fyId_fkey" FOREIGN KEY ("fyId") REFERENCES "FinancialYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentLink" ADD CONSTRAINT "DocumentLink_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TermsTemplate" ADD CONSTRAINT "TermsTemplate_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;



-- ─── Backfill (data only; nothing is dropped) ───────────────────────────────
-- The two GST registrations. Existing documents all belong to the Pvt Ltd.
INSERT INTO "Company" ("id","code","legalName","tradeName","gstin","pan","stateCode","stateName","addressLine1","addressLine2","city","pincode","einvoiceApplicable","isDefault","isActive","createdAt","updatedAt")
VALUES
  ('co_sp_pvt','SP','Sumesh Petroleum Pvt Ltd','Sumesh Petroleum','24ABACS2821F1ZT','ABACS2821F','24','Gujarat','Plot 226–227, GIDC Makarpura',NULL,'Vadodara','390010',true,true,true,now(),now()),
  ('co_sp_firm','SPF','Sumesh Petroleum (proprietary firm)','Sumesh Petroleum','24AHLPS7551A1ZC','AHLPS7551A','24','Gujarat','Plot 226–227, GIDC Makarpura',NULL,'Vadodara','390010',false,false,true,now(),now())
ON CONFLICT ("id") DO NOTHING;

-- Financial years 25-26 and 26-27 for each company (26-27 is current).
INSERT INTO "FinancialYear" ("id","companyId","code","startDate","endDate","isCurrent","createdAt","updatedAt") VALUES
  ('fy_sp_2526','co_sp_pvt','25-26','2025-04-01','2026-03-31',false,now(),now()),
  ('fy_sp_2627','co_sp_pvt','26-27','2026-04-01','2027-03-31',true,now(),now()),
  ('fy_spf_2526','co_sp_firm','25-26','2025-04-01','2026-03-31',false,now(),now()),
  ('fy_spf_2627','co_sp_firm','26-27','2026-04-01','2027-03-31',true,now(),now())
ON CONFLICT ("companyId","code") DO NOTHING;

-- Every existing user may work in the Pvt Ltd (default); super admins also in the firm.
INSERT INTO "UserCompany" ("id","userId","companyId","isDefault","createdAt")
SELECT 'uc_' || u."id" || '_sp', u."id", 'co_sp_pvt', true, now() FROM "User" u WHERE u."customerId" IS NULL
ON CONFLICT ("userId","companyId") DO NOTHING;
INSERT INTO "UserCompany" ("id","userId","companyId","isDefault","createdAt")
SELECT 'uc_' || u."id" || '_spf', u."id", 'co_sp_firm', false, now()
FROM "User" u JOIN "Role" r ON r."id" = u."roleId" WHERE r."code" = 'SUPER_ADMIN'
ON CONFLICT ("userId","companyId") DO NOTHING;

-- Existing documents belong to the Pvt Ltd.
UPDATE "Lead" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "Quotation" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "SalesOrder" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "ProformaInvoice" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "Invoice" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "Payment" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "Expense" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "JournalEntry" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "PurchaseRequisition" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "RequestForQuotation" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "PurchaseOrder" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "GoodsReceipt" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "SupplierBill" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "GateInward" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "ReturnReceipt" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "MaterialIssue" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "FinishedGoodsReceipt" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "StockTransaction" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "ProductionOrder" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "WorkOrder" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "QualityInspection" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "RentalBooking" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "RentalAgreement" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "RentalSettlement" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "ServiceRequest" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "JobCard" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "AmcContract" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "DispatchChallan" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "CommissioningReport" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "Tender" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "OilSample" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "ExportOrder" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "CommercialContract" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "EmdLedger" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;
UPDATE "VendorQuotation" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL;

-- Warehouses: classify by name so existing stores get a sensible kind.
UPDATE "Warehouse" SET "kind" = 'RENTAL_YARD' WHERE "kind" = 'MAIN' AND "name" ILIKE '%rental%';
UPDATE "Warehouse" SET "kind" = 'WIP' WHERE "kind" = 'MAIN' AND ("name" ILIKE '%wip%' OR "name" ILIKE '%work in progress%');
UPDATE "Warehouse" SET "kind" = 'FINISHED_GOODS' WHERE "kind" = 'MAIN' AND "name" ILIKE '%finished%';
