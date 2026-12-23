# Database schema

Source of truth: `packages/database/prisma/schema.prisma`. Database: PostgreSQL, `sumesh_erp`.

Models: 141.

## Migration history

Active migrations are in `packages/database/prisma/migrations`. The earlier consolidated baseline is preserved in `packages/database/prisma/migrations_legacy`.

The transformation added `20261222120000_portals_reconciliation_sync`, which:

- adds optional `User.vendorId` linked to `Vendor`, for vendor portal accounts;
- creates `BankStatementLine` for imported bank statement lines and confirmed matches;
- creates `SyncOperation` for offline upload tracking and duplicate prevention.

No tables were dropped and no business records were deleted by this migration.

## Backup before transformation

`backups/db-2026-12-22-before-transformation` contains a JSON export of each table, taken before the transformation changes. The folder is excluded from Git because it contains business data and password hashes.

## Document storage

Current transactional documents use `Doc` and `DocLine`. Document types are defined in `packages/domain/src/doc-types.ts`, and form fields in `packages/domain/src/doc-forms.ts`. Earlier application tables such as `Quotation`, `SalesOrder`, `Invoice`, `PurchaseOrder`, `RentalAgreement` and `ServiceRequest` remain and are shown read-only on the history pages.

## Models

| Model | Table mapping | Fields | Relations |
|---|---|---:|---|
| `Role` | `Role` | 9 |  |
| `Permission` | `Permission` | 6 |  |
| `RolePermission` | `RolePermission` | 5 | Permission, Role |
| `User` | `User` | 48 | Activity, AuditLog, Customer, Employee, Lead, Project, Quotation, Role, ServiceRequest, UserTask, Vendor, Warehouse |
| `Session` | `Session` | 9 | User |
| `PasswordResetToken` | `PasswordResetToken` | 7 | User |
| `OtpCode` | `OtpCode` | 8 | User |
| `UserActivity` | `UserActivity` | 7 | User |
| `AuditLog` | `AuditLog` | 13 | User |
| `Department` | `Department` | 6 |  |
| `Employee` | `Employee` | 35 | Department |
| `Customer` | `Customer` | 57 | Machine, User |
| `CustomerSite` | `CustomerSite` | 15 | Customer |
| `CustomerContact` | `CustomerContact` | 11 | Customer |
| `Lead` | `Lead` | 46 | Company, Customer, User |
| `Activity` | `Activity` | 15 | Customer, Lead, User |
| `Quotation` | `Quotation` | 33 | Company, Customer, Lead, Quotation, User |
| `QuotationLine` | `QuotationLine` | 11 | Product, Quotation |
| `SalesOrder` | `SalesOrder` | 27 | Company, Customer, Quotation |
| `SalesOrderLine` | `SalesOrderLine` | 10 | Product, SalesOrder |
| `ProductCategory` | `ProductCategory` | 5 |  |
| `Product` | `Product` | 56 | BomComponent, ProductCategory, Warehouse |
| `Bom` | `Bom` | 16 | Product |
| `BomComponent` | `BomComponent` | 10 | Bom, Product |
| `Vendor` | `Vendor` | 33 | User |
| `PurchaseRequisition` | `PurchaseRequisition` | 13 | Company |
| `RequestForQuotation` | `RequestForQuotation` | 16 | Company, PurchaseRequisition |
| `RfqLine` | `RfqLine` | 6 | RequestForQuotation |
| `RfqVendor` | `RfqVendor` | 6 | RequestForQuotation, Vendor |
| `VendorQuotation` | `VendorQuotation` | 19 | Company, RequestForQuotation, Vendor |
| `VendorQuotationLine` | `VendorQuotationLine` | 11 | VendorQuotation |
| `PurchaseRequisitionLine` | `PurchaseRequisitionLine` | 6 | PurchaseRequisition |
| `PurchaseOrder` | `PurchaseOrder` | 20 | Company, PurchaseRequisition, Vendor |
| `PurchaseOrderLine` | `PurchaseOrderLine` | 11 | PurchaseOrder |
| `GoodsReceipt` | `GoodsReceipt` | 13 | Company, PurchaseOrder, Warehouse |
| `GoodsReceiptLine` | `GoodsReceiptLine` | 11 | GoodsReceipt, InventoryItem, PurchaseOrderLine |
| `Warehouse` | `Warehouse` | 17 | Product, User |
| `InventoryItem` | `InventoryItem` | 22 | Product, Warehouse |
| `StockTransaction` | `StockTransaction` | 13 | Company, InventoryItem, Warehouse |
| `ProductionOrder` | `ProductionOrder` | 22 | Company, Product, SalesOrder |
| `WorkOrder` | `WorkOrder` | 18 | Company, ProductionOrder |
| `QualityInspection` | `QualityInspection` | 19 | Company, ProductionOrder |
| `Machine` | `RentalEquipment` | 59 | Customer, Product, Warehouse |
| `MachineEvent` | `MachineEvent` | 14 | Machine |
| `RentalBooking` | `RentalBooking` | 26 | Company, Customer, Machine |
| `RentalHandover` | `RentalHandover` | 15 | Machine, RentalBooking |
| `RentalSiteLog` | `RentalSiteLog` | 13 | Machine, RentalBooking |
| `RentalSettlement` | `RentalSettlement` | 14 | Company, RentalBooking |
| `RentalAgreement` | `RentalAgreement` | 9 | Company, RentalBooking |
| `ServiceRequest` | `ServiceRequest` | 36 | AmcContract, Company, Customer, Machine, User |
| `JobCard` | `JobCard` | 26 | Company, ServiceRequest |
| `AmcContract` | `AmcContract` | 21 | Company, Customer |
| `AmcMachine` | `AmcMachine` | 7 | AmcContract, Machine |
| `Invoice` | `Invoice` | 35 | Company, Customer, RentalBooking, SalesOrder |
| `InvoiceLine` | `InvoiceLine` | 7 | Invoice |
| `ProformaInvoice` | `ProformaInvoice` | 31 | Company, Customer, Quotation, SalesOrder |
| `ProformaInvoiceLine` | `ProformaInvoiceLine` | 7 | ProformaInvoice |
| `AdvanceAdjustment` | `AdvanceAdjustment` | 7 | Invoice, ProformaInvoice |
| `BusinessEvent` | `BusinessEvent` | 6 |  |
| `Payment` | `Payment` | 20 | Company, Customer, Invoice, ProformaInvoice, Vendor |
| `Expense` | `Expense` | 11 | Company |
| `LedgerAccount` | `LedgerAccount` | 13 | LedgerAccount |
| `JournalEntry` | `JournalEntry` | 16 | Company |
| `JournalLine` | `JournalLine` | 12 | JournalEntry, LedgerAccount |
| `Notification` | `Notification` | 17 |  |
| `Document` | `Document` | 17 |  |
| `AiConversation` | `AiConversation` | 8 |  |
| `AiMessage` | `AiMessage` | 8 | AiConversation |
| `AiUsageLog` | `AiUsageLog` | 13 | AiConversation |
| `AiDocumentAssist` | `AiDocumentAssist` | 13 |  |
| `CompanySetting` | `CompanySetting` | 6 |  |
| `LeaveRequest` | `LeaveRequest` | 13 | Employee |
| `AttendanceRecord` | `AttendanceRecord` | 10 | Employee |
| `Vehicle` | `Vehicle` | 13 |  |
| `Driver` | `Driver` | 9 |  |
| `TransportTrip` | `TransportTrip` | 21 | Customer, Driver, Vehicle |
| `Project` | `Project` | 18 | Customer, User |
| `ProjectMilestone` | `ProjectMilestone` | 9 | Project |
| `ProjectTask` | `ProjectTask` | 9 | Project |
| `CommercialContract` | `CommercialContract` | 17 | Company, Customer, Project |
| `UserTask` | `UserTask` | 18 | User |
| `FormDraft` | `FormDraft` | 9 | User |
| `UserFavourite` | `UserFavourite` | 7 | User |
| `UserDashboardPreference` | `UserDashboardPreference` | 9 | User |
| `SavedListView` | `SavedListView` | 10 | User |
| `RecentSearch` | `RecentSearch` | 5 | User |
| `NotificationPreference` | `NotificationPreference` | 11 | User |
| `DocumentTemplate` | `DocumentTemplate` | 10 |  |
| `MaterialReservation` | `MaterialReservation` | 10 | InventoryItem, ProductionOrder |
| `NumberSeries` | `NumberSeries` | 8 |  |
| `ApprovalRule` | `ApprovalRule` | 14 |  |
| `ApprovalDecision` | `ApprovalDecision` | 13 | ApprovalRule |
| `DispatchChallan` | `DispatchChallan` | 20 | Company, Invoice |
| `InspectionTemplate` | `InspectionTemplate` | 8 |  |
| `AutomationRule` | `AutomationRule` | 22 |  |
| `AutomationExecution` | `AutomationExecution` | 9 | AutomationRule |
| `HelpArticle` | `HelpArticle` | 9 |  |
| `SavedReport` | `SavedReport` | 7 |  |
| `AiSettings` | `AiSettings` | 11 |  |
| `OrderMilestone` | `OrderMilestone` | 11 | SalesOrder |
| `DrawingApproval` | `DrawingApproval` | 14 | SalesOrder |
| `MaterialIssue` | `MaterialIssue` | 19 | Company, MaterialIssue, SalesOrder |
| `MaterialIssueLine` | `MaterialIssueLine` | 5 | MaterialIssue |
| `FinishedGoodsReceipt` | `FinishedGoodsReceipt` | 14 | Company |
| `CalibrationRecord` | `CalibrationRecord` | 15 |  |
| `Tender` | `Tender` | 15 | Company |
| `VendorRating` | `VendorRating` | 13 | Vendor |
| `VendorPriceHistory` | `VendorPriceHistory` | 9 | Vendor |
| `CommissioningReport` | `CommissioningReport` | 17 | Company |
| `OilSample` | `OilSample` | 20 | Company, Customer |
| `OilTestResult` | `OilTestResult` | 14 | OilSample |
| `PriceList` | `PriceList` | 11 |  |
| `PriceListItem` | `PriceListItem` | 9 | PriceList |
| `ExportOrder` | `ExportOrder` | 18 | Company, Customer, SiteLocation |
| `SiteLocation` | `SiteLocation` | 9 |  |
| `EmdLedger` | `EmdLedger` | 13 | Company, Customer |
| `ModuleRecord` | `ModuleRecord` | 14 |  |
| `GateInward` | `GateInward` | 15 | Company, DispatchChallan |
| `GateInwardLine` | `GateInwardLine` | 9 | GateInward |
| `ReturnReceipt` | `ReturnReceipt` | 11 | Company, DispatchChallan |
| `ReturnReceiptLine` | `ReturnReceiptLine` | 11 | ReturnReceipt |
| `SupplierBill` | `SupplierBill` | 25 | Company, GoodsReceipt, PurchaseOrder, Vendor |
| `SupplierBillLine` | `SupplierBillLine` | 8 | SupplierBill |
| `FeedbackTemplate` | `FeedbackTemplate` | 7 |  |
| `FeedbackQuestion` | `FeedbackQuestion` | 6 | FeedbackTemplate |
| `ServiceFeedback` | `ServiceFeedback` | 9 | FeedbackTemplate, ServiceRequest |
| `SmsLog` | `SmsLog` | 7 |  |
| `FinancialYearClose` | `FinancialYearClose` | 7 |  |
| `Company` | `Company` | 70 |  |
| `FinancialYear` | `FinancialYear` | 12 | Company |
| `UserCompany` | `UserCompany` | 7 | Company, User |
| `DocSeries` | `DocSeries` | 13 | Company, FinancialYear |
| `DocumentLink` | `DocumentLink` | 11 | Company |
| `TermsTemplate` | `TermsTemplate` | 11 | Company |
| `Doc` | `Doc` | 71 | Company, Customer, CustomerSite, DocAllocation, Machine, Vendor |
| `DocAllocation` | `DocAllocation` | 13 | Doc |
| `DocLine` | `DocLine` | 25 | Doc, Machine, Product |
| `StockMove` | `StockMove` | 19 | Company, Product, Warehouse |
| `StockBalance` | `StockBalance` | 11 | Company, Product, Warehouse |
| `BankStatementLine` | `BankStatementLine` | 16 |  |
| `SyncOperation` | `SyncOperation` | 8 |  |

## Accounting mapping requiring review

Some control-account keys were attached to earlier ledger accounts that used the same code:

| Code | Stored name | Control key | Intended control account |
|---|---|---|---|
| 1100 | Sundry Debtors | BANK | Bank |
| 4100 | Sales – Rental | SALES | Sales — machines & spares |
| 4200 | Sales – Services | RENT_INCOME | Rent income — machines |
| 5100 | Salaries & Wages | PURCHASES | Purchases |
| 5200 | Freight Outward | EXP_SITE | Site expenses |

Existing postings were not moved. The balance sheet lists these conflicts for accountant review. New control accounts whose code is already used by a differently named account are now created under a separate code instead of attaching the key to that account.
