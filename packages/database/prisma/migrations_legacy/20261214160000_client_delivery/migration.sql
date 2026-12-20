-- Additive client-delivery fields. No drops, no data resets.

ALTER TABLE "GoodsReceiptLine" ADD COLUMN "batchNo" TEXT;
ALTER TABLE "GoodsReceiptLine" ADD COLUMN "heatNo" TEXT;
ALTER TABLE "GoodsReceiptLine" ADD COLUMN "serialNumbers" TEXT;

ALTER TABLE "MaterialIssue" ADD COLUMN "salesOrderId" TEXT;
ALTER TABLE "MaterialIssue" ADD COLUMN "projectRef" TEXT;
ALTER TABLE "MaterialIssue" ADD COLUMN "parentIssueId" TEXT;
ALTER TABLE "MaterialIssue" ADD COLUMN "level" INTEGER NOT NULL DEFAULT 1;

CREATE INDEX "MaterialIssue_salesOrderId_idx" ON "MaterialIssue"("salesOrderId");
CREATE INDEX "MaterialIssue_parentIssueId_idx" ON "MaterialIssue"("parentIssueId");

ALTER TABLE "MaterialIssue" ADD CONSTRAINT "MaterialIssue_salesOrderId_fkey"
  FOREIGN KEY ("salesOrderId") REFERENCES "SalesOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MaterialIssue" ADD CONSTRAINT "MaterialIssue_parentIssueId_fkey"
  FOREIGN KEY ("parentIssueId") REFERENCES "MaterialIssue"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "RentalEquipment" ADD COLUMN "depreciationMethod" TEXT;
ALTER TABLE "RentalEquipment" ADD COLUMN "usefulLifeMonths" INTEGER;
ALTER TABLE "RentalEquipment" ADD COLUMN "salvageValue" DECIMAL(14,2);

CREATE TABLE "GateInward" (
  "id" TEXT NOT NULL,
  "girNo" TEXT NOT NULL,
  "challanId" TEXT,
  "sourceType" TEXT NOT NULL DEFAULT 'VENDOR',
  "partyName" TEXT,
  "vehicleNo" TEXT,
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "notes" TEXT,
  "status" TEXT NOT NULL DEFAULT 'RECEIVED',
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GateInward_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "GateInward_girNo_key" ON "GateInward"("girNo");
CREATE INDEX "GateInward_challanId_idx" ON "GateInward"("challanId");
CREATE INDEX "GateInward_receivedAt_idx" ON "GateInward"("receivedAt");

ALTER TABLE "GateInward" ADD CONSTRAINT "GateInward_challanId_fkey"
  FOREIGN KEY ("challanId") REFERENCES "DispatchChallan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "GateInwardLine" (
  "id" TEXT NOT NULL,
  "gateInwardId" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL,
  "unit" TEXT NOT NULL DEFAULT 'NOS',
  "batchNo" TEXT,
  "heatNo" TEXT,
  "serialNumbers" TEXT,
  CONSTRAINT "GateInwardLine_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "GateInwardLine_gateInwardId_idx" ON "GateInwardLine"("gateInwardId");
ALTER TABLE "GateInwardLine" ADD CONSTRAINT "GateInwardLine_gateInwardId_fkey"
  FOREIGN KEY ("gateInwardId") REFERENCES "GateInward"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ReturnReceipt" (
  "id" TEXT NOT NULL,
  "receiptNo" TEXT NOT NULL,
  "challanId" TEXT NOT NULL,
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "notes" TEXT,
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReturnReceipt_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ReturnReceipt_receiptNo_key" ON "ReturnReceipt"("receiptNo");
CREATE INDEX "ReturnReceipt_challanId_idx" ON "ReturnReceipt"("challanId");
ALTER TABLE "ReturnReceipt" ADD CONSTRAINT "ReturnReceipt_challanId_fkey"
  FOREIGN KEY ("challanId") REFERENCES "DispatchChallan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ReturnReceiptLine" (
  "id" TEXT NOT NULL,
  "returnReceiptId" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL,
  "damagedQty" DECIMAL(14,3) NOT NULL DEFAULT 0,
  "lostQty" DECIMAL(14,3) NOT NULL DEFAULT 0,
  "batchNo" TEXT,
  "heatNo" TEXT,
  "serialNumbers" TEXT,
  "condition" TEXT NOT NULL DEFAULT 'GOOD',
  CONSTRAINT "ReturnReceiptLine_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ReturnReceiptLine_returnReceiptId_idx" ON "ReturnReceiptLine"("returnReceiptId");
ALTER TABLE "ReturnReceiptLine" ADD CONSTRAINT "ReturnReceiptLine_returnReceiptId_fkey"
  FOREIGN KEY ("returnReceiptId") REFERENCES "ReturnReceipt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SupplierBill" (
  "id" TEXT NOT NULL,
  "billNo" TEXT NOT NULL,
  "vendorBillNo" TEXT NOT NULL,
  "vendorId" TEXT NOT NULL,
  "poId" TEXT,
  "grnId" TEXT,
  "billDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "taxableAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "cgst" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "sgst" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "igst" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "freight" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "totalAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'REGISTERED',
  "matchNotes" TEXT,
  "eligibleForPayment" BOOLEAN NOT NULL DEFAULT false,
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupplierBill_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SupplierBill_billNo_key" ON "SupplierBill"("billNo");
CREATE UNIQUE INDEX "SupplierBill_vendorId_vendorBillNo_key" ON "SupplierBill"("vendorId", "vendorBillNo");
CREATE INDEX "SupplierBill_status_idx" ON "SupplierBill"("status");
CREATE INDEX "SupplierBill_poId_idx" ON "SupplierBill"("poId");
CREATE INDEX "SupplierBill_grnId_idx" ON "SupplierBill"("grnId");

ALTER TABLE "SupplierBill" ADD CONSTRAINT "SupplierBill_vendorId_fkey"
  FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SupplierBill" ADD CONSTRAINT "SupplierBill_poId_fkey"
  FOREIGN KEY ("poId") REFERENCES "PurchaseOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SupplierBill" ADD CONSTRAINT "SupplierBill_grnId_fkey"
  FOREIGN KEY ("grnId") REFERENCES "GoodsReceipt"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "SupplierBillLine" (
  "id" TEXT NOT NULL,
  "supplierBillId" TEXT NOT NULL,
  "poLineId" TEXT,
  "description" TEXT NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL,
  "unitPrice" DECIMAL(14,2) NOT NULL,
  "gstRate" DECIMAL(5,2) NOT NULL DEFAULT 18,
  CONSTRAINT "SupplierBillLine_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SupplierBillLine_supplierBillId_idx" ON "SupplierBillLine"("supplierBillId");
CREATE INDEX "SupplierBillLine_poLineId_idx" ON "SupplierBillLine"("poLineId");
ALTER TABLE "SupplierBillLine" ADD CONSTRAINT "SupplierBillLine_supplierBillId_fkey"
  FOREIGN KEY ("supplierBillId") REFERENCES "SupplierBill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "FeedbackTemplate" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FeedbackTemplate_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "FeedbackTemplate_code_key" ON "FeedbackTemplate"("code");

CREATE TABLE "FeedbackQuestion" (
  "id" TEXT NOT NULL,
  "templateId" TEXT NOT NULL,
  "prompt" TEXT NOT NULL,
  "answerType" TEXT NOT NULL DEFAULT 'TEXT',
  "sortOrder" INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "FeedbackQuestion_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "FeedbackQuestion_templateId_idx" ON "FeedbackQuestion"("templateId");
ALTER TABLE "FeedbackQuestion" ADD CONSTRAINT "FeedbackQuestion_templateId_fkey"
  FOREIGN KEY ("templateId") REFERENCES "FeedbackTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ServiceFeedback" (
  "id" TEXT NOT NULL,
  "templateId" TEXT NOT NULL,
  "serviceRequestId" TEXT,
  "jobCardId" TEXT,
  "respondent" TEXT,
  "answers" JSONB NOT NULL,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ServiceFeedback_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ServiceFeedback_serviceRequestId_idx" ON "ServiceFeedback"("serviceRequestId");
CREATE INDEX "ServiceFeedback_templateId_idx" ON "ServiceFeedback"("templateId");
ALTER TABLE "ServiceFeedback" ADD CONSTRAINT "ServiceFeedback_templateId_fkey"
  FOREIGN KEY ("templateId") REFERENCES "FeedbackTemplate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ServiceFeedback" ADD CONSTRAINT "ServiceFeedback_serviceRequestId_fkey"
  FOREIGN KEY ("serviceRequestId") REFERENCES "ServiceRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "SmsLog" (
  "id" TEXT NOT NULL,
  "toNumber" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'SAVED',
  "note" TEXT,
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SmsLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SmsLog_createdAt_idx" ON "SmsLog"("createdAt");

CREATE TABLE "FinancialYearClose" (
  "id" TEXT NOT NULL,
  "fyLabel" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "checklist" JSONB,
  "closedAt" TIMESTAMP(3),
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FinancialYearClose_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "FinancialYearClose_fyLabel_key" ON "FinancialYearClose"("fyLabel");
