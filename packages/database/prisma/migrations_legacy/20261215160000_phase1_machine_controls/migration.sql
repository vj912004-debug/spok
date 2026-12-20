-- Phase 1 additive: machine register, rental ops, service entitlement, approvals, e-invoice stubs

-- User lockout
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lockedAt" TIMESTAMP(3);

-- Customer risk + sites
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "riskFlag" TEXT;
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "riskNotes" TEXT;

CREATE TABLE IF NOT EXISTS "CustomerSite" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "code" TEXT,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "contactName" TEXT,
    "contactPhone" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerSite_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CustomerSite_customerId_idx" ON "CustomerSite"("customerId");
ALTER TABLE "CustomerSite" DROP CONSTRAINT IF EXISTS "CustomerSite_customerId_fkey";
ALTER TABLE "CustomerSite" ADD CONSTRAINT "CustomerSite_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Equipment status enum additions (idempotent)
DO $$ BEGIN ALTER TYPE "EquipmentStatus" ADD VALUE 'UNDER_SERVICE'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "EquipmentStatus" ADD VALUE 'SOLD_INSTALLED'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Machine fields on RentalEquipment
ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "hourMeter" DECIMAL(14,2) NOT NULL DEFAULT 0;
ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "warrantyStart" TIMESTAMP(3);
ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "warrantyEnd" TIMESTAMP(3);
ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "warrantyMonths" INTEGER;
ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "currentCustomerId" TEXT;
ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "currentSiteName" TEXT;
ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "salesOrderId" TEXT;
ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "productionOrderId" TEXT;
ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "qualityInspectionId" TEXT;
CREATE INDEX IF NOT EXISTS "RentalEquipment_currentCustomerId_idx" ON "RentalEquipment"("currentCustomerId");
CREATE INDEX IF NOT EXISTS "RentalEquipment_ownershipType_idx" ON "RentalEquipment"("ownershipType");
ALTER TABLE "RentalEquipment" DROP CONSTRAINT IF EXISTS "RentalEquipment_currentCustomerId_fkey";
ALTER TABLE "RentalEquipment" ADD CONSTRAINT "RentalEquipment_currentCustomerId_fkey" FOREIGN KEY ("currentCustomerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "MachineEvent" (
    "id" TEXT NOT NULL,
    "equipmentId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT,
    "entityType" TEXT,
    "entityId" TEXT,
    "actorId" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,
    CONSTRAINT "MachineEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "MachineEvent_equipmentId_occurredAt_idx" ON "MachineEvent"("equipmentId", "occurredAt");
CREATE INDEX IF NOT EXISTS "MachineEvent_entityType_entityId_idx" ON "MachineEvent"("entityType", "entityId");
ALTER TABLE "MachineEvent" DROP CONSTRAINT IF EXISTS "MachineEvent_equipmentId_fkey";
ALTER TABLE "MachineEvent" ADD CONSTRAINT "MachineEvent_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "RentalEquipment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rental ops
CREATE TABLE IF NOT EXISTS "RentalHandover" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "equipmentId" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "checklistJson" JSONB,
    "hourMeter" DECIMAL(14,2),
    "conditionNotes" TEXT,
    "photoDocIds" JSONB,
    "accessoriesJson" JSONB,
    "completedAt" TIMESTAMP(3),
    "completedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RentalHandover_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "RentalHandover_bookingId_idx" ON "RentalHandover"("bookingId");
CREATE INDEX IF NOT EXISTS "RentalHandover_equipmentId_idx" ON "RentalHandover"("equipmentId");
ALTER TABLE "RentalHandover" DROP CONSTRAINT IF EXISTS "RentalHandover_bookingId_fkey";
ALTER TABLE "RentalHandover" ADD CONSTRAINT "RentalHandover_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "RentalBooking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RentalHandover" DROP CONSTRAINT IF EXISTS "RentalHandover_equipmentId_fkey";
ALTER TABLE "RentalHandover" ADD CONSTRAINT "RentalHandover_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "RentalEquipment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "RentalSiteLog" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "equipmentId" TEXT NOT NULL,
    "logDate" TIMESTAMP(3) NOT NULL,
    "runningHours" DECIMAL(10,2),
    "litresProcessed" DECIMAL(14,3),
    "oilTestBefore" JSONB,
    "oilTestAfter" JSONB,
    "notes" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RentalSiteLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "RentalSiteLog_bookingId_logDate_idx" ON "RentalSiteLog"("bookingId", "logDate");
CREATE INDEX IF NOT EXISTS "RentalSiteLog_equipmentId_idx" ON "RentalSiteLog"("equipmentId");
ALTER TABLE "RentalSiteLog" DROP CONSTRAINT IF EXISTS "RentalSiteLog_bookingId_fkey";
ALTER TABLE "RentalSiteLog" ADD CONSTRAINT "RentalSiteLog_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "RentalBooking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RentalSiteLog" DROP CONSTRAINT IF EXISTS "RentalSiteLog_equipmentId_fkey";
ALTER TABLE "RentalSiteLog" ADD CONSTRAINT "RentalSiteLog_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "RentalEquipment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "RentalSettlement" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "depositHeld" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "damageCharges" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "otherCharges" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "refundAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "notes" TEXT,
    "settledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RentalSettlement_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "RentalSettlement_bookingId_key" ON "RentalSettlement"("bookingId");
ALTER TABLE "RentalSettlement" DROP CONSTRAINT IF EXISTS "RentalSettlement_bookingId_fkey";
ALTER TABLE "RentalSettlement" ADD CONSTRAINT "RentalSettlement_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "RentalBooking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Service status enum (idempotent)
DO $$ BEGIN ALTER TYPE "ServiceStatus" ADD VALUE 'TRIAGED'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "ServiceStatus" ADD VALUE 'VISIT_SCHEDULED'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "ServiceStatus" ADD VALUE 'AWAITING_PARTS'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "ServiceStatus" ADD VALUE 'RESOLVED'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "ServiceStatus" ADD VALUE 'CLOSED'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE "ServiceRequest" ADD COLUMN IF NOT EXISTS "equipmentId" TEXT;
ALTER TABLE "ServiceRequest" ADD COLUMN IF NOT EXISTS "amcContractId" TEXT;
ALTER TABLE "ServiceRequest" ADD COLUMN IF NOT EXISTS "entitlementSource" TEXT;
ALTER TABLE "ServiceRequest" ADD COLUMN IF NOT EXISTS "triagedAt" TIMESTAMP(3);
ALTER TABLE "ServiceRequest" ADD COLUMN IF NOT EXISTS "slaDueAt" TIMESTAMP(3);
ALTER TABLE "ServiceRequest" ADD COLUMN IF NOT EXISTS "repeatFault" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS "ServiceRequest_equipmentId_idx" ON "ServiceRequest"("equipmentId");
CREATE INDEX IF NOT EXISTS "ServiceRequest_serialNumber_idx" ON "ServiceRequest"("serialNumber");

ALTER TABLE "AmcContract" ADD COLUMN IF NOT EXISTS "visitsDone" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "AmcContract" ADD COLUMN IF NOT EXISTS "renewalAlert60Sent" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "AmcContract" ADD COLUMN IF NOT EXISTS "renewalAlert30Sent" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS "AmcMachine" (
    "id" TEXT NOT NULL,
    "amcId" TEXT NOT NULL,
    "equipmentId" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AmcMachine_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AmcMachine_amcId_equipmentId_key" ON "AmcMachine"("amcId", "equipmentId");
CREATE INDEX IF NOT EXISTS "AmcMachine_equipmentId_idx" ON "AmcMachine"("equipmentId");
ALTER TABLE "AmcMachine" DROP CONSTRAINT IF EXISTS "AmcMachine_amcId_fkey";
ALTER TABLE "AmcMachine" ADD CONSTRAINT "AmcMachine_amcId_fkey" FOREIGN KEY ("amcId") REFERENCES "AmcContract"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AmcMachine" DROP CONSTRAINT IF EXISTS "AmcMachine_equipmentId_fkey";
ALTER TABLE "AmcMachine" ADD CONSTRAINT "AmcMachine_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "RentalEquipment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ServiceRequest" DROP CONSTRAINT IF EXISTS "ServiceRequest_equipmentId_fkey";
ALTER TABLE "ServiceRequest" ADD CONSTRAINT "ServiceRequest_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "RentalEquipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ServiceRequest" DROP CONSTRAINT IF EXISTS "ServiceRequest_amcContractId_fkey";
ALTER TABLE "ServiceRequest" ADD CONSTRAINT "ServiceRequest_amcContractId_fkey" FOREIGN KEY ("amcContractId") REFERENCES "AmcContract"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Invoice e-invoice stubs
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "irn" TEXT;
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "irnAckNo" TEXT;
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "irnAckDate" TIMESTAMP(3);
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "einvoiceQr" TEXT;
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "ewayBillNo" TEXT;
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "ewayBillDate" TIMESTAMP(3);
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "tdsAmount" DECIMAL(14,2) NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS "Invoice_irn_idx" ON "Invoice"("irn");

CREATE TABLE IF NOT EXISTS "ApprovalRule" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "field" TEXT,
    "operator" TEXT NOT NULL DEFAULT 'GTE',
    "threshold" DECIMAL(14,4) NOT NULL,
    "approverRoleCodes" JSONB NOT NULL,
    "preventSelfApproval" BOOLEAN NOT NULL DEFAULT true,
    "escalationHours" INTEGER,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ApprovalRule_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ApprovalRule_code_key" ON "ApprovalRule"("code");

CREATE TABLE IF NOT EXISTS "ApprovalDecision" (
    "id" TEXT NOT NULL,
    "ruleId" TEXT,
    "documentType" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "documentNo" TEXT,
    "requestedById" TEXT,
    "decidedById" TEXT,
    "decision" TEXT NOT NULL,
    "amount" DECIMAL(14,2),
    "reason" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ApprovalDecision_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ApprovalDecision_documentType_documentId_idx" ON "ApprovalDecision"("documentType", "documentId");
CREATE INDEX IF NOT EXISTS "ApprovalDecision_decision_createdAt_idx" ON "ApprovalDecision"("decision", "createdAt");
ALTER TABLE "ApprovalDecision" DROP CONSTRAINT IF EXISTS "ApprovalDecision_ruleId_fkey";
ALTER TABLE "ApprovalDecision" ADD CONSTRAINT "ApprovalDecision_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "ApprovalRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "DispatchChallan" (
    "id" TEXT NOT NULL,
    "challanNo" TEXT NOT NULL,
    "salesOrderId" TEXT,
    "rentalBookingId" TEXT,
    "invoiceId" TEXT,
    "customerId" TEXT,
    "transporterName" TEXT,
    "lrNumber" TEXT,
    "vehicleNo" TEXT,
    "packingListJson" JSONB,
    "ewayBillNo" TEXT,
    "dispatchedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DispatchChallan_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "DispatchChallan_challanNo_key" ON "DispatchChallan"("challanNo");
CREATE INDEX IF NOT EXISTS "DispatchChallan_salesOrderId_idx" ON "DispatchChallan"("salesOrderId");
CREATE INDEX IF NOT EXISTS "DispatchChallan_rentalBookingId_idx" ON "DispatchChallan"("rentalBookingId");
ALTER TABLE "DispatchChallan" DROP CONSTRAINT IF EXISTS "DispatchChallan_invoiceId_fkey";
ALTER TABLE "DispatchChallan" ADD CONSTRAINT "DispatchChallan_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "InspectionTemplate" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "qcType" "QcType" NOT NULL DEFAULT 'FINAL',
    "parameters" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "InspectionTemplate_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "InspectionTemplate_code_key" ON "InspectionTemplate"("code");
