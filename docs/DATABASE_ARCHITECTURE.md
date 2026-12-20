# Database Architecture

**ORM:** Prisma · **DB:** PostgreSQL · **Schema:** `packages/database/prisma/schema.prisma`  
**Updated:** 2026-12-12  

---

## Principles

1. One centralized database for all verticals.  
2. Normalized entities — no single generic “transactions” table.  
3. Decimal for money; FKs; unique document numbers; indexes on foreign keys and search fields.  
4. Soft deactivate for applicable masters; immutable posted stock/finance movements.  
5. Extend existing models before creating parallel masters.  
6. Machine strategy (D1=A): evolve `RentalEquipment` as the shared machine register; expose `/machines`.

---

## Entity groups (as-built ↔ target)

### Foundation
`User`, `Role`, `Permission`, `RolePermission`, `Session`, `PasswordResetToken`, `OtpCode`, `UserActivity`, `AuditLog`, `Department`, `Employee`, `CompanySetting`, `NumberSeries`, `ApprovalRule`, `ApprovalDecision` (or equivalent), `UserPreference` / favourites / drafts.

**Target adds / deepen:** `Branch`, `CostCentre`, `BusinessVertical` (or enum + settings), richer approval escalation.

### Masters
`Customer`, `CustomerContact`, `CustomerSite`, `Vendor`, `Product`, `ProductCategory`, `Bom`, `BomComponent`, `Warehouse`, `InventoryItem`.

**Target adds:** `PriceList`, `UnitOfMeasure`, `UnitConversion`, `TaxMaster`, checklist templates; BOM operations; circular-BOM guards.

### Sales / CRM
`Lead`, `Activity`, `Quotation`, `QuotationLine`, `SalesOrder`, `SalesOrderLine`.

**Target adds:** `QuotationRevision`, `DrawingApproval`, `OrderMilestone`, `Tender`.

### Purchase / inventory
`PurchaseRequisition` (+ lines), `RequestForQuotation`, `RfqLine`, `RfqVendor`, `VendorQuotation` (+ lines), `PurchaseOrder` (+ lines), `GoodsReceipt` (+ lines), `StockTransaction`, `MaterialReservation`.

**Target adds:** dedicated `MaterialIssue`, `MaterialReturn`, `StockTransfer` document, `StockAudit`, `ItemBatch`, `ItemSerial`.

### Production / quality
`ProductionOrder`, `WorkOrder`, `QualityInspection`.

**Target adds:** `FinishedGoodsReceipt`, `OutsourcedJob`, `CalibrationRecord`, `NonConformance`, inspection templates.

### Machine / dispatch
`RentalEquipment` (Machine), `MachineEvent`, dispatch challan models, `TransportTrip`, `Vehicle`, `Driver`.

**Target adds:** ownership/location/status history tables if events insufficient; `CommissioningReport`; packing list entity.

### Rental
`RentalBooking`, `RentalAgreement`, `RentalHandover`, `RentalSiteLog`, `RentalSettlement`.

**Target adds:** `RentalExtension`, `ReconditioningJob`, `RentalBillingPeriod`, deposit ledger lines.

### Service
`ServiceRequest`, `JobCard`, `AmcContract`, `AmcMachine`.

**Target adds:** `ServiceAssessment`, `ServiceOrder`, `SiteVisit`, `Warranty`, `WarrantyClaim`, labour/spare/expense line tables.

### Finance
`Invoice`, `InvoiceLine`, `Payment`, `Expense`, `LedgerAccount`, `JournalEntry`, `JournalLine`.

**Target adds:** `CreditNote`, `DebitNote`, `PaymentAllocation`, bank recon, `FixedAsset`, period lock flags.

### Intelligence / UX
`Notification`, `Document`, `DocumentTemplate`, `AiConversation`, `AiMessage`, `AiUsageLog`, `AiDocumentAssist`, `AutomationRule`, `UserTask`, etc.

---

## Relationship overview (Mermaid)

```mermaid
erDiagram
  Customer ||--o{ CustomerContact : has
  Customer ||--o{ CustomerSite : has
  Customer ||--o{ Lead : originates
  Customer ||--o{ Quotation : quoted
  Customer ||--o{ SalesOrder : orders
  Customer ||--o{ RentalBooking : rents
  Customer ||--o{ ServiceRequest : requests
  Customer ||--o{ Invoice : billed

  Product ||--o{ Bom : engineered
  Bom ||--o{ BomComponent : contains
  Product ||--o{ InventoryItem : stocked
  Warehouse ||--o{ InventoryItem : holds
  InventoryItem ||--o{ StockTransaction : moves

  SalesOrder ||--o{ ProductionOrder : plans
  ProductionOrder ||--o{ WorkOrder : stages
  ProductionOrder ||--o{ QualityInspection : inspects
  QualityInspection ||--o| RentalEquipment : registers_machine

  RentalEquipment ||--o{ RentalBooking : fleet
  RentalEquipment ||--o{ MachineEvent : timeline
  RentalEquipment ||--o{ ServiceRequest : serviced
  RentalEquipment ||--o{ AmcMachine : covered

  Vendor ||--o{ PurchaseOrder : supplies
  PurchaseOrder ||--o{ GoodsReceipt : receives
  GoodsReceipt ||--o{ QualityInspection : incoming_qc

  Quotation ||--o| SalesOrder : converts
  Invoice ||--o{ Payment : settles
```

---

## Document numbering

- Model: `NumberSeries` (`docType`, prefix, FY flag, next value).  
- Allocator: `allocateDocumentNo` (row-locked, concurrency-safe).  
- Spec prefixes: `QT`, `SO`, `WO`, `PO`, `GRN`, `INV`, `RC`, `TKT`, `AMC`, `JW`, etc.  
- **Gap:** migrate remaining `generateCode` call sites to series allocator.

---

## Migration rules

- Additive migrations preferred.  
- Never delete business records in migrations.  
- Backfill Machine from QC/rental carefully.  
- Seed = labelled development data only.
