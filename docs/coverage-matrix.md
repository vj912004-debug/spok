# Coverage matrix — Spec vs as-built

**Audit date:** 2026-03-12  
**Statuses:** `DONE` | `PARTIAL` | `MISSING` | `NEEDS DECISION`  
**Evidence:** schema `packages/database/prisma/schema.prisma`, API under `apps/api/src/`, UI under `apps/web/src/app/(app)/`.

---

## Stack (detected — reuse)

Next.js 16 + NestJS 12 + Prisma/PostgreSQL monorepo. See `docs/as-built.md`.

---

## M1 Admin, users and security

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Users CRUD | DONE | `User`, `apps/api/src/users`, `/users`, `/users/new` | |
| Roles + permission matrix VIEW/CREATE/EDIT/DELETE/APPROVE/EXPORT/PRINT | PARTIAL | `PermissionAction` enum; seed `MODULES`×`ACTIONS`; `GET /roles`, `GET /roles/permissions/all` | No role create/edit or permission-assign write API — matrix is seed/DB only |
| Field-level hiding (cost, margin, vendor price) | PARTIAL | UI hint on quotations new page; product margin shown without hard server gate | No permission codes for field masks; API still returns cost fields |
| Record-level scope (own/team/all) | MISSING | — | Assignee filters exist ad hoc; no scope engine |
| Password policy | PARTIAL | bcrypt hash on reset/create | No complexity/expiry rules enforced in `auth.service` |
| 2FA mandatory Owner/Accounts | PARTIAL | `User.twoFactorEnabled`, `twoFactorSecret` | Login does not challenge 2FA; no enroll/verify endpoints used |
| Lockout | PARTIAL | `UserStatus.LOCKED` | Failed login does not increment lockout |
| Session timeout | PARTIAL | `Session` model with `expiresAt`, `refreshTokenHash`, `revokedAt` | Login returns JWT only; **zero** API usage of `Session` table today |
| Approval rules engine (discount, PO value, deposit waiver, credit override, test cert, disputed settlement) | PARTIAL | `/approvals` inbox aggregates quotations DRAFT/SENT, PR SUBMITTED, PO DRAFT, BOM DRAFT | No threshold rules, no self-approval block, no escalation/delegation models |
| No self-approval | MISSING | — | |
| Escalation / delegation | MISSING | — | |
| Company settings GSTIN, letterhead, FY | PARTIAL | `CompanySetting` keys via `settings.service`; PDF hardcodes letterhead text | No image letterhead upload; FY not driving numbering |
| Document numbering series (QT-, SO-, WO-, PO-, GRN-, INV-, RC-, TKT-, AMC-, JW- + FY) | PARTIAL | `NumberSeries` model + seed QUOTATION; runtime `generateCode` prefixes LEAD/QUO/PO/GRN/MO/WO/SR/JC/AMC/INV… | Series table unused by allocator; prefixes ≠ spec; no FY in `generateCode` |
| Tax master | PARTIAL | Per-product/invoice `gstRate`; company state for CGST/SGST | No HSN/tax master table |
| Audit trail who/what/old/new/when/IP | PARTIAL | `AuditLog` writes via `AuditService`; customer profile reads some rows | No `GET /audit` list/query controller (`audit` permission seeded but unused for listing) |
| Login history | DONE | `UserActivity` LOGIN + AuditLog | |
| AI-action log | DONE | `AiUsageLog`, `AiDocumentAssist` | Prompt version / user decision fields incomplete vs spec |
| Consent log | MISSING | — | WhatsApp opt-in not modelled |
| Backups status / integration health | MISSING | — | |
| Soft delete only | PARTIAL | deactivate customers/vendors/products | Many entities hard-deletable; no global `deletedAt` |

---

## M2 Master data

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Customer | DONE | `Customer`, `/customers`, 360 page | |
| Contact | DONE | `CustomerContact` | |
| Site | MISSING | Free-text `siteLocation` on service | No Site master / multi-site per customer |
| ProductModel | DONE (as Product) | `Product`, categories, tech attrs JSON | Naming ≠ ProductModel |
| BOM multi-level, variants, versions, Approved/Draft | PARTIAL | `Bom` revision + DRAFT/APPROVED/SUPERSEDED; flat components | No recursive multi-level explode UI; no variants |
| Item serial/batch + reorder | PARTIAL | `Product.trackSerial/trackBatch`; `InventoryItem` reorder; stock ledger | Serial assignment on finished goods incomplete (see M10/M12) |
| Vendor + rating | PARTIAL | `Vendor` | Rating/price-history tables thin or absent |
| Price lists | MISSING | Product sellingPrice only | No customer/price-list entity |
| Warehouses | DONE | `Warehouse` | Types not enum-enforced to production/spares/… |
| UoM | PARTIAL | String `uom`/`unit` fields | No UoM master / conversion |
| HSN/GST rates | PARTIAL | `Product.hsnCode`, `gstRate` | No central rate master |
| Checklist / inspection templates | MISSING | QC `parameters` JSON freeform | No template library |

---

## M3 Document management

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Upload linked to entity | DONE | `Document` entityType/entityId; `/documents` | |
| Drawings/datasheets/manuals categories | PARTIAL | `category` string | No enforced taxonomy |
| Versioning | PARTIAL | `version` Int default 1 | No check-in/out version chain |
| Signed URLs | MISSING | Local `storagePath` | |
| Virus scan | MISSING | — | |

---

## M4 CRM

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Lead capture IndiaMART/TradeIndia/ExportHub/web/WhatsApp/email/calls/exhibitions | PARTIAL | `Lead.source` free string | No inbound integrations/webhooks |
| Buy/Rent/Service type | PARTIAL | `LeadCategory` MANUFACTURING/RENTAL/SERVICE/… | Not labelled Buy/Rent/Service exactly |
| Requirement fields (oil type, LPH, vacuum, transformer rating, rental duration…) | PARTIAL | `requirementNotes`, `interestedProduct`, `estimatedQty` | Structured requirement schema missing |
| Statuses New→Lost + reason required | PARTIAL | `LeadStatus` includes REQUIREMENT_RECEIVED, QUOTATION_SENT (≠ Quoted); `lostReason` | Lost reason not strictly required in API |
| Scoring | PARTIAL | AI `leadScoring` tool + UI button | Heuristic/AI draft only; not persisted score field |
| Assignment/routing | PARTIAL | `assignedToId` | No auto-routing rules |
| Duplicate detection | PARTIAL | Leads new UI dup hint (client) | No server-side hard block |
| SLA first response | MISSING | — | |
| Activities timeline | DONE | `Activity` types CALL/MEETING/EMAIL/WHATSAPP/VISIT/TASK/NOTE | |
| Tender/RFQ tracker | MISSING | — | Customer RFQ ≠ purchase RFQ |

---

## M5 Quotation

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Costing from BOM | PARTIAL | BOM costing service; quotation lines manual | No one-click BOM→quote explode |
| Versions | MISSING | Single quotation row | No revision chain |
| PDF letterhead | PARTIAL | `pdf.util` + `/quotations/:id/pdf` | Static text letterhead |
| Discount approval | PARTIAL | discount fields + approve status + inbox | No threshold rules |
| Validity/expiry | DONE | `validUntil`, status EXPIRED | Expiry job may be manual |
| Margin hidden | PARTIAL | UI note | Server still exposes costs |
| Win/loss reasons | PARTIAL | Lead `lostReason`; quote REJECTED | Structured win reason incomplete |

---

## M6 Sales order

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Customer PO attachment | PARTIAL | Documents module can link | No dedicated SO PO field/workflow |
| Drawing approval | MISSING | Product drawingNumber fields only | |
| Order confirmation + delivery date | PARTIAL | `deliveryDate`, status CONFIRMED | No OC PDF/email automation |
| Payment milestones | MISSING | — | |
| Amendments | MISSING | — | |
| Partial dispatch | MISSING | Status DISPATCHED only | |
| Status tracking | DONE | `SalesOrderStatus` enum | |

---

## M7 Purchase

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Requisition | DONE | `PurchaseRequisition` | |
| Auto from BOM shortage/reorder | PARTIAL | Automation hooks / low-stock tools | Not full MRP explode→PR |
| RFQ + comparison | DONE | `RequestForQuotation`, `VendorQuotation` | |
| PO + approval | DONE | `PurchaseOrder` + approvals inbox | Threshold rules missing |
| Vendor rating / price history | PARTIAL | Vendor master | Dedicated history/rating weak |

---

## M8 Inventory

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Warehouses typed | PARTIAL | `Warehouse` | Types free-text |
| GRN | DONE | `GoodsReceipt` via purchase | |
| Issue/return vs WO/ticket/rental | PARTIAL | `StockTransaction` types; `MaterialReservation` in schema | `MaterialReservation` unused by API services (reserve only via stock txn); no dedicated material-issue / FG-receipt documents |
| Transfer | DONE | API + `/inventory/transfer` page | |
| Adjustment | PARTIAL | Stock txn types | UI may be thin |
| Serial/batch tracking | PARTIAL | Flags on Product | Ledger lines without serial lots |
| Reorder alerts | DONE | Low stock query + automation | |
| Stock ledger / valuation | PARTIAL | Transactions + unitCost | Full valuation reports limited |
| No negative stock | DONE | `inventory.service` row lock | |

---

## M9 Production

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| WO from SO + approved BOM | PARTIAL | `ProductionOrder.salesOrderId`; stages as `WorkOrder` | BOM auto-attach / explosion incomplete |
| Job cards fabrication/welding/… | PARTIAL | `WorkOrder.stageName` free text | No fixed stage template library |
| Material issue | PARTIAL | `MaterialReservation` | Issue posting partial |
| Outsourced job-work challan/return | MISSING | — | |
| Progress / delay alerts | PARTIAL | Status + AI delayed production tool; operator UI | |
| Hold/release rules | PARTIAL | `ON_HOLD` status | Rules engine missing |

---

## M10 Quality

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Incoming / in-process / final templates | PARTIAL | `QcType`; `parameters` JSON | No template master |
| Final test report (vacuum, flow, BDV…) | PARTIAL | Freeform notes/parameters | Structured certificate schema missing |
| Certificate PDF | MISSING | — | |
| QC head approval | PARTIAL | PASSED/FAILED statuses | No role-gated approve workflow |
| Serial assigned only after QC | DONE | `QualityService.cascade` requires `serialNumber` on FINAL PASSED | |
| Calibration register | MISSING | — | |

---

## M11 Dispatch

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Packing list | MISSING | — | |
| Delivery challan | MISSING | Logistics trips only | |
| Transporter / LR | PARTIAL | `TransportTrip`, vehicles, drivers; `linkedModule`/`linkedEntityId` on schema | Create-trip API never sets link fields; not SO/rental-linked |
| E-way bill | MISSING | — | |
| Partial dispatch | MISSING | — | |
| Installation / commissioning report + signature | PARTIAL | ServiceType INSTALLATION/COMMISSIONING | No structured commissioning form + signature capture |

---

## M12 Machine register

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Shared Machine (sold + rental + service) | PARTIAL | `RentalEquipment` + `/machines` alias + `MachineEvent`; QC creates sold machines | Full ownership-transfer history UI and all docs FK’d still expanding |
| Serial unique | PARTIAL | Unique on rental equipment | Sold machines not registered |
| Ownership Sold/Company-Rental/… | PARTIAL | `ownershipType` string default OWNED | Enum incomplete vs spec |
| Status set | PARTIAL | `EquipmentStatus` | Differs from spec labels |
| Current customer/site | PARTIAL | Via active booking | No first-class currentSite |
| Warranty / AMC link | PARTIAL | Service request warranty/amc strings; AMC by customer not machine | |
| Hour meter | MISSING | — | |
| Full timeline | PARTIAL | Equipment 360 UI aggregates some links | Not complete build→test→dispatch→rent→service history |
| QR plate | PARTIAL | `qrCode`/`barcode` + `/barcode` resolve | |
| Ownership transfer history | MISSING | — | |

---

## M13 Rental

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Rental quote (multi rate types, deposit, damage terms) | PARTIAL | Equipment rates; booking charges; quotation type RENTAL | Dedicated rental-quote object thin |
| Customer risk flag | MISSING | — | |
| Contract + billing cycle + deposit | PARTIAL | `RentalAgreement`, `billingCycle`, `securityDeposit` | E-sign missing |
| Fleet calendar no double book | DONE | Overlap check in `rentals.service` | |
| Respects maintenance | PARTIAL | Status UNDER_MAINTENANCE excluded in availability | |
| Handover checklist + mandatory photos | MISSING | — | |
| Delivery challan | MISSING | — | |
| Daily site log (hours, litres, oil tests) | MISSING | — | |
| Invoice per billing cycle | PARTIAL | `rental-billing` → invoice | Automation of cycles partial |
| Extension / early return | PARTIAL | `actualReturnDate`, status RETURNED | Extension workflow thin |
| Return inspection vs handover | MISSING | — | |
| Damage charges / settlement / deposit refund | MISSING | Deposit stored; no ledger/settlement flow | |
| Reconditioning job | MISSING | — | |
| Utilisation / idle / maint-vs-rent reports | PARTIAL | Rental reports/dashboard | Incomplete KPI set |

---

## M14 Service

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Ticket intake channels | PARTIAL | Manual create; QR on job card | No WhatsApp/email inbound |
| Auto warranty/AMC entitlement | PARTIAL | String fields on request | No auto lookup by serial→Machine→AMC |
| Triage / priority / SLA | PARTIAL | Priority enum; status OPEN→… | SLA timers missing; statuses ≠ spec |
| Engineer assignment | DONE | `engineerId` | |
| Status flow (spec) | PARTIAL | OPEN/ASSIGNED/IN_PROGRESS/COMPLETED/CANCELLED | Missing Triaged, Visit Scheduled, Awaiting Parts, Resolved, Closed |
| Mobile visit report offline | PARTIAL | `/services/field` web screen | No PWA offline queue |
| Check-in/out, photos, signature, geo | PARTIAL | Job card fields + customerSignOff bool | No geo/photo/signature capture pipeline |
| Parts chargeable flag | PARTIAL | `materialsUsed` text | No stock issue linkage |
| AMC machines covered, visits/year, auto schedule, 60/30 renewal | PARTIAL | `AmcContract` visitCount, dates | No machine list; no auto visits; no renewal automation |
| Job work oil filtration end-to-end | PARTIAL | ServiceType OIL_FILTRATION | No oil-in/pre/post/certificate chain |
| Spares sales / repeat-fault flag | MISSING | — | |

---

## M15 Accounts and GST

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Sales/rental/service invoices | DONE | `InvoiceType`, finance module | |
| E-invoice IRN+QR | MISSING | — | |
| E-way bill | MISSING | — | |
| Credit/debit notes | MISSING | — | |
| Receipts with TDS | PARTIAL | `Payment` | No TDS fields |
| Vendor bills & payments | PARTIAL | PURCHASE invoice type + payments | AP incomplete |
| Receivables ageing | PARTIAL | Outstanding report | Full ageing buckets partial |
| Credit-limit check | PARTIAL | `Customer.creditLimit` | Enforcement on SO/invoice missing/weak |
| Rental deposit ledger | MISSING | Deposit on booking only | |
| Journals | DONE | `JournalEntry` / lines | |
| GST reports | PARTIAL | Report export with GSTIN | GSTR-1/3B packs missing |
| Tally export | MISSING | Optional — mark NEEDS DECISION if in scope | |

---

## M16 Costing and profitability

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Actual vs quoted per machine | MISSING | BOM standard cost only | No actual cost rollup to Machine |
| Per rental / per ticket | MISSING | — | |
| Margin by product/customer/line | PARTIAL | Product UI margin estimate; owner dashboard revenue | No dedicated profitability module |

---

## M17 AI automation

| Spec tool | Status | Evidence |
|-----------|--------|----------|
| classify_lead | MISSING | — |
| extract_requirements | PARTIAL | Document extract / free assist | Not lead-specific tool |
| draft_reply / followup | PARTIAL | `followup_message` assist |
| score_lead | PARTIAL | `lead_score` / `leadScoring` |
| draft_quote | PARTIAL | `quotation_description` |
| find_similar_jobs | MISSING | — |
| check_po_vs_quote | MISSING | — |
| read_document | PARTIAL | `/ai/documents` |
| compare_photos | MISSING | — |
| transcribe_and_structure | PARTIAL | Voice in panel mentioned in AI docs | Field STT incomplete |
| troubleshoot (RAG + citations) | PARTIAL | Chat tools + citations pattern | No manual RAG corpus |
| draft_certificate | MISSING | — |
| draft_renewal_quote | MISSING | — |
| payment_reminder | PARTIAL | assist type |
| owner_qa (tools, no SQL) | PARTIAL | `AiToolsService` intent tools | |
| daily_summary | PARTIAL | Intent summaries | Not scheduled |
| predictions | MISSING | — |
| Store prompt version, inputs, output, model, cost, user decision | PARTIAL | `AiUsageLog` tokens/model | Missing prompt version + decision capture |

All AI paths are draft/human-approve oriented in docs; finance mutation blocked by design.

---

## M18 Notifications and WhatsApp

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| In-app notifications | DONE | `Notification`, centre UI | |
| Templates + triggers list | PARTIAL | `DocumentTemplate`; automation actions | Many triggers unimplemented |
| Two-way WhatsApp inbox | MISSING | Provider stub only | |
| Opt-in / quiet hours | PARTIAL | `NotificationPreference` | Opt-in consent log missing |
| Email / SMS | PARTIAL | Email SKIPPED without creds; SMS absent | |

---

## M19 Dashboards and reports

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Owner / Sales / Production / Rental / Service / Accounts dashboards | PARTIAL | `/dashboard`, `/dashboards/*`, `/insights`, `/reports` | Spec depth incomplete |
| Drill-down | PARTIAL | Links to lists | |
| Excel/PDF export | PARTIAL | ExcelJS reports; quote/invoice PDF | Scheduled reports missing |
| Scheduled reports | MISSING | Prisma `SavedReport` model exists; no dedicated API controller / scheduler | |

---

## M20 Mobile app (PWA) and portal

| Item | Status | Evidence | Absent / notes |
|------|--------|----------|----------------|
| Engineer PWA offline queue | MISSING | Field web page only; no service worker/manifest | |
| QR / camera / signature / geo | PARTIAL | Barcode resolve; sign-off boolean | Capture stack missing |
| Customer portal | MISSING | — | |

---

## Optional

| Item | Status | Evidence |
|------|--------|----------|
| HR attendance / expenses | PARTIAL | HR employees, leave, attendance; expenses under finance | Payroll deferred (README) |
| E-signature rental agreements | MISSING | `signedAt` field only |
| Machine telemetry | MISSING | — |

---

## Counts (approximate)

| Status | Count (checklist rows) |
|--------|-------------------------|
| DONE | ~35 |
| PARTIAL | ~90 |
| MISSING | ~55 |
| NEEDS DECISION | ~3 (Machine model strategy; Tally in scope; 2FA mandatory roles) |
