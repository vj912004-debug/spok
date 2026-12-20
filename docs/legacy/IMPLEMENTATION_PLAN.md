# Sumesh Petroleum ERP — Implementation Plan (Approval Gate)

**Status:** Phase 0 refreshed (2026-12-12) for **SUMESH ONE** design identity — awaiting approval for Phase 1 UI  
**Canonical requirements:** `docs/ERP_REQUIREMENTS.md`  
**Design:** `docs/DESIGN_SYSTEM.md` · `docs/UI_UX_GUIDELINES.md`  
**Analysis:** `docs/PROJECT_ANALYSIS.md` · Checklist: `docs/MODULE_CHECKLIST.md`  
**Principle:** Extend existing NestJS + Next.js + Prisma ERP. No rebuild. No duplicate tables/modules.  
**Stack:** `apps/web` (Next.js), `apps/api` (NestJS JWT RBAC), `packages/database` (PostgreSQL + Prisma)  

> Backend/ops batches already landed (`PHASE1_PROGRESS.md`, `PHASE2_PROGRESS.md`).  
> Next gate: apply SUMESH ONE tokens, branding, density/dark mode, and shell polish — without breaking working modules.

---

## Executive summary

| Layer | Reality today |
|-------|----------------|
| Backend domains | Broad: CRM → Mfg → Purchase → Inventory → Rental → Services → Finance → HR → Logistics → Projects → Docs → AI |
| UI maturity | Mostly **list + create modal**; **no detail pages**, thin forms vs master field specs |
| Biggest gaps | RFQ, material issue/FG receipt, machine maintenance, payroll, CoA/journals/P&L, service quote→bill FKs, activities UI, role permission editor, year-based doc numbers |
| Strategy | **Deepen existing modules** (forms, detail pages, validations, workflows) before adding greenfield entities |

**Do not rebuild.** Phase work = enrich schema only when needed, reuse APIs, upgrade UI to list + detail + proper forms.

---

## 1. Existing modules & status

Legend: **Strong** = usable E2E · **Partial** = API solid / UI shallow · **Thin** = scaffold only · **Missing** = no real capability

| Module | Status | Exists today | Gap vs master prompt |
|--------|--------|--------------|----------------------|
| Auth (JWT login / me / reset) | Partial | Working | Sessions/2FA unused |
| Users | Partial | List + create | Edit/detail, link employee |
| Roles | Thin | Read-only list | Permission matrix editor |
| Settings | Partial | Key/value company settings | Fiscal year, numbering series UI |
| Company dashboard | Partial | Live KPIs + charts | Date/vertical filters incomplete |
| Mfg / Rental / Service dashboards | Partial | Separate routes + APIs | Filters, charts depth |
| Customers | Partial | CRUD API + modal | Full form, 360° profile page |
| Leads + pipeline | Partial | API + kanban + modal | Full lead form, convert UX |
| Activities / follow-ups | Thin UI | Full API | **No sidebar page** |
| Quotations | Partial | Approve/send/convert + PDF | Line GST UI, detail page |
| Sales orders | Partial | CRUD + statuses | Detail, delivery workflow |
| Vendors | Partial | CRUD | Full form, rating |
| Purchase PR / PO / GRN | Partial | Tabbed UI + workflows | RFQ missing; richer forms |
| RFQ / vendor comparison | **Missing** | — | New models + UI |
| Products | Thin | API + modal | Specs, images, stock fields |
| BOM | Partial | Approve/revise API | Multi-level UX, detail |
| Production orders | Partial | Orders + stages | Plan, material issue, FG |
| Quality | Partial | Inspections | Parameter checklists |
| Material issue / FG receipt | **Missing** | Stock OUT only | Dedicated docs |
| Machine maintenance | **Missing** | Status enum only | New model |
| Equipment master | Thin | CRUD | Full asset form + docs |
| Rental booking → bill | Partial | Overlap block, agreement, bill | Enquiry/quote/dispatch/return forms |
| Service requests / job cards / AMC | Partial | Core CRUD | Quote/order/site visit/completion |
| Inventory + transfer | Partial | Warehouses, items, TRANSFER | Inward/outward/adjustment forms |
| Invoices / payments / expenses | Partial | GST invoices + PDF | Receipts UX, CoA |
| Chart of accounts / P&L / BS | **Missing** | Registers only | New accounting layer |
| HR employees / leave / attendance | Partial | Tabbed UI | Full employee form; payroll missing |
| Payroll | **Missing** | Deferred in schema | Later phase |
| Logistics | Partial | Vehicles/drivers/trips | Dispatch challan link |
| Projects / commercial contracts | Partial | CRUD | Milestone UI depth |
| Documents | Partial | Upload/list | Link to entity detail |
| Notifications | Partial | In-app | Preferences, schedulers |
| Reports | Partial | 5 + Excel | More reports + PDF |
| AI assistant | Partial | Chat/search/assist/docs | Optional; keep as-is |

---

## 2. Missing modules (priority order)

1. **Activities / Follow-ups UI** (API exists)  
2. **Customer / Lead / Quotation / SO detail pages + full forms**  
3. **RFQ + vendor quotation comparison**  
4. **Material Issue + Finished Goods Receipt**  
5. **Machine / Equipment maintenance work orders**  
6. **Rental: enquiry, quotation, dispatch, return** (as first-class docs or enriched booking statuses + forms)  
7. **Service: quotation, service order, site visit, completion**  
8. **Stock inward / outward / adjustment** dedicated forms  
9. **Chart of Accounts + journals + P&L / Balance Sheet**  
10. **Payroll**  
11. **Role permission editor**  
12. **Document numbering series** (configurable `LEAD-2026-0001` style)

---

## 3. Database: existing vs required new

### Keep & extend (do not duplicate)

| Existing models (core) | Extend with fields / relations as needed |
|------------------------|------------------------------------------|
| User, Role, Permission, AuditLog | — |
| Department, Employee, LeaveRequest, AttendanceRecord | Employee bank/PAN later; Payroll later |
| Customer, CustomerContact, Lead, Activity | Lead verticals, follow-up fields |
| Quotation, QuotationLine, SalesOrder, SalesOrderLine | CGST/SGST/IGST splits optional |
| Product, ProductCategory, Bom, BomComponent | Specs, images, tracking flags |
| Vendor, PurchaseRequisition(+Line), PurchaseOrder(+Line), GoodsReceipt(+Line) | — |
| Warehouse, InventoryItem, StockTransaction | Item type enum |
| ProductionOrder, WorkOrder, QualityInspection | Link to material issues |
| RentalEquipment, RentalBooking, RentalAgreement | Dispatch/return fields or child tables |
| ServiceRequest, JobCard, AmcContract | ServiceOrder, SiteVisit later |
| Invoice, InvoiceLine, Payment, Expense | Ledger later |
| Notification, Document, CompanySetting | — |
| Vehicle, Driver, TransportTrip | — |
| Project, ProjectMilestone, ProjectTask, CommercialContract | — |
| Ai* models | Unchanged |

### New tables (only when phase needs them)

| New model | Phase | Purpose |
|-----------|-------|---------|
| `NumberSeries` | 1 | Configurable yearly document sequences |
| `Rfq`, `RfqLine`, `VendorQuote`, `VendorQuoteLine` | 2 | RFQ + comparison |
| `MaterialIssue`, `MaterialIssueLine` | 3 | Production issue |
| `FinishedGoodsReceipt` | 3 | FG inward from production |
| `MaintenanceOrder` | 3–4 | Machine / rental equipment maintenance |
| `RentalDispatch`, `RentalReturn` *(or enrich booking)* | 4 | Prefer child tables if booking becomes too large |
| `ServiceQuotation`, `ServiceOrder`, `SiteVisit` | 5 | Service commercial + field pack |
| `Account`, `JournalEntry`, `JournalLine` | 2–6 | Double-entry foundation |
| `PayrollRun`, `PayrollLine` | 6+ | After HR master complete |

**Rule:** Prefer adding columns/relations on existing models before creating parallel masters (one Customer, one Vendor, one Item hub).

---

## 4. Forms & required fields (by phase focus)

### Global form standard (every Phase 1+ module)

Must ship: **List · Add · Edit · Detail · Search/filters · Status · Attachments hook · History/audit · Export where relevant · Permissions**.

Desktop: two-column sections. Mobile: single column. Server-side validation for all money/qty rules.

### Phase 1 forms (approval → implement next)

#### A. Company Settings
- Company name, GSTIN, PAN, address, phone, email, default GST %, currency, fiscal year start month, state (for CGST/SGST vs IGST)

#### B. User (admin)
- Email*, password* (create), first/last name*, phone, role*, employee link, status*

#### C. Role (view + later edit matrix)
- Role code/name; permission checkboxes by module×action (Phase 1: view matrix; edit if time)

#### D. Lead — Add/Edit
**Required:** company name, contact person, mobile, status, priority  
**Important:** email, city/state, lead source, vertical interest, expected value, follow-up date, assigned user, notes  
**Attachments:** optional via Documents (`entityType=Lead`)

#### E. Customer — Add/Edit
**Required:** company name  
**Important:** GSTIN (format validate), billing city/state, phone, email, payment terms, credit limit, category, contacts (name + mobile)  
**Detail page:** quotations, orders, rentals, services, invoices, payments, outstanding, documents, activities

#### F. Vendor — Add/Edit
**Required:** company name  
**Important:** GSTIN, contact, city/state, materials supplied, payment terms

#### G. Activity / Follow-up — Add/Edit *(new UI)*
**Required:** type, related lead or customer, due date  
**Important:** outcome, notes, assigned user, complete action

#### H. Dashboards
Filters: today / week / month / year / custom; vertical chips. Data from existing dashboard APIs only (no hardcoded KPIs).

*(Full field matrices for Mfg/Rental/Services from the master prompt are deferred to Phases 3–5 but will follow the same form standard.)*

---

## 5. API endpoints required

### Already exist (reuse)

`/auth/*`, `/users`, `/roles`, `/settings`, `/dashboard/*`, `/customers`, `/vendors`, `/leads`, `/activities`, `/quotations`, `/sales-orders`, `/products`, `/boms`, `/purchase/*`, `/inventory/*`, `/production/*`, `/quality/*`, `/equipment`, `/rentals/*`, `/services/*`, `/finance/*`, `/hr/*`, `/logistics/*`, `/projects`, `/contracts`, `/documents`, `/notifications`, `/reports/*`, `/ai/*`

### Phase 1 API work (minimal)

| Change | Why |
|--------|-----|
| Extend Lead / Customer DTOs + Prisma fields if missing (source, vertical, alt phone, etc.) | Match Phase 1 forms |
| `GET /customers/:id/profile` (or enrich `GET :id`) | 360° detail |
| `GET /leads/:id` already exists — ensure includes activities | Detail page |
| `NumberSeries` service + use in new codes | Optional in P1 if time; else keep current `PREFIX-0001` and upgrade in P2 |
| Roles: `PUT /roles/:id/permissions` | Permission matrix save |
| Keep all existing routes | No breaking changes |

### Later phases (new)

- Phase 2: `/purchase/rfqs`, `/purchase/vendor-quotes`, `/accounts/coa`, journals  
- Phase 3: `/production/material-issues`, `/production/fg-receipts`, `/maintenance`  
- Phase 4: `/rentals/dispatches`, `/rentals/returns` (or booking sub-routes)  
- Phase 5: `/services/quotations`, `/services/orders`, `/services/site-visits`  
- Phase 6: `/hr/payroll`, logistics challan polish, report expansions  

---

## 6. Relationships between modules

```
Customer ─┬─ Lead / Activity
          ├─ Quotation → SalesOrder → ProductionOrder → WorkOrder / QC
          │                      └─ Invoice → Payment
          ├─ RentalBooking → Agreement → Invoice(RENTAL)
          ├─ ServiceRequest → JobCard → (future ServiceOrder) → Invoice(SERVICE)
          ├─ AmcContract / CommercialContract / Project
          └─ TransportTrip

Vendor ─── PurchaseRequisition → PurchaseOrder → GoodsReceipt → InventoryItem / StockTransaction
                                                              └─ Invoice(PURCHASE) → Payment

Product ── Bom → ProductionOrder
       └─ InventoryItem (optional)

Employee / User ── assignments (leads, job cards, projects)
Document ── polymorphic entityType + entityId
```

**Shared masters (never split by vertical):** Customer, Vendor, Product/Item, Warehouse, User/Employee, Invoice/Payment.

---

## 7. Role permissions

### Existing modules × actions
`VIEW | CREATE | EDIT | DELETE | APPROVE | EXPORT | PRINT` on:  
`dashboard, users, roles, customers, vendors, leads, quotations, sales_orders, products, bom, purchase, inventory, production, quality, rental, service, finance, hr, dispatch, documents, reports, audit`

### Seeded roles (17)
SUPER_ADMIN, DIRECTOR, ADMIN, SALES_*, PURCHASE_*, PRODUCTION_*, STORE_MANAGER, QUALITY_CONTROL, RENTAL_MANAGER, SERVICE_*, ACCOUNTS_MANAGER, HR_MANAGER, EMPLOYEE

### Master prompt roles not yet separate seeds
Management, Quality Manager (use QUALITY_CONTROL), Rental Executive, Store Employee, Accountant, HR Executive, Logistics Manager — **map to existing or add in Phase 1 seed** without breaking codes.

### Phase 1 permission rules
| Role | Phase 1 access |
|------|----------------|
| SUPER_ADMIN / DIRECTOR | All |
| ADMIN | All except destructive role edits (current) |
| SALES_MANAGER / EXEC | dashboard, customers, leads, quotations, sales_orders, reports |
| Others | Unchanged until their phase |

Enforce on every new/edited endpoint with existing `PermissionsGuard`.

---

## 8. Development phases & dependencies

```
Phase 1 ──► Phase 2 ──► Phase 3
   │            │          │
   │            ├──────────┼──► Phase 4 (rental depth needs customers + finance + inventory)
   │            │          └──► Phase 5 (services depth needs customers + finance + HR)
   │            └──► Phase 6 (HR/logistics/projects polish)
   └──► Phase 7 (notifications jobs + AI polish) can run parallel after P1
```

| Phase | Scope | Depends on | Exit criteria |
|-------|-------|------------|---------------|
| **1** | Auth polish, users, roles matrix, settings, dashboards filters, **CRM customers/leads/activities**, vendors, **detail pages + proper forms** | Existing DB | CRUD + permissions tested; no regression on login |
| **2** | Quotations/SO form depth, purchase RFQ, inventory forms, invoice/receipt UX, CoA foundation | P1 customers/vendors | Quote→SO; PR→PO→GRN→stock; invoice GST |
| **3** | Products/BOM depth, production plan/order, material issue, QC, FG, costing start | P2 inventory + SO | SO→MO→issue→QC→FG |
| **4** | Equipment full form, availability, booking/contract, dispatch/return, rental invoice, maint | P1–2 | No double-book; dispatch→return→bill |
| **5** | Service request depth, quote/order, job card, site visit, AMC, service invoice | P1 + HR link | Request→job→sign-off→invoice |
| **6** | HR depth, payroll start, logistics challan, projects/contracts polish, documents, reports | P1–5 data | Reports export OK |
| **7** | Notification jobs, email/WhatsApp, AI hardening | Stable ERP | AI off ⇒ ERP still works |

### After each phase (mandatory)
1. Form validation tests  
2. API CRUD + workflow tests  
3. Permission checks (denied role)  
4. Calculation checks (GST, totals)  
5. Regression smoke on prior phases  
6. Update `docs/IMPLEMENTATION_PLAN.md` completion notes  

---

## Recommended Phase 1 delivery (after you approve)

1. **Customer** detail page + full add/edit form (sections)  
2. **Lead** detail + full form + pipeline keep  
3. **Activities** page in CRM nav (wire existing API)  
4. **Vendor** form parity with customer  
5. **Settings** company profile completeness  
6. **Users** edit + status; **Roles** permission matrix (view/save)  
7. **Dashboard** date-range filter on overview  
8. **Number series** design (implement if low-risk; else document defer to P2)  
9. Smoke test + fix regressions only — **no Phase 2+ modules**

---

## Approval

Reply with one of:

- **Approve Phase 1** — start implementing Phase 1 only  
- **Approve Phase 1 with changes:** …  
- **Revise plan:** …  

No Phase 1 coding will start until you approve.

---

## 9. Smart automation, UX & AI extension (master addendum)

**Specs (do not duplicate modules — integrate):**

| Document | Scope |
|----------|--------|
| [`docs/SMART_AUTOMATION.md`](./SMART_AUTOMATION.md) | Layer-1 automation, conversion chains, barcodes, operator/field UIs, dashboards, workspace, approvals, 360, templates |
| [`docs/USER_EXPERIENCE.md`](./USER_EXPERIENCE.md) | Smart forms, Cmd+K search, quick actions, tables, Simple/Advanced, i18n, help, mobile UX |
| [`docs/AI_ASSISTANCE.md`](./AI_ASSISTANCE.md) | Optional Layer-3 AI — extends existing `apps/api/src/ai` + panel |
| [`docs/AUTOMATION_RULES.md`](./AUTOMATION_RULES.md) | Automation Configuration Centre — allow-listed triggers/actions only |
| [`docs/AI_SECURITY.md`](./AI_SECURITY.md) | Human control, RBAC tools, injection, secrets, budgets |
| [`docs/AI.md`](./AI.md) | Runtime AI principles (keep as short ops guide) |

### Already present (reuse — do not rebuild)

- [x] AI assistant panel + `/ai/*` chat, search, assist, documents  
- [x] Provider-independent LLM + works when AI off (tools/templates)  
- [x] Quote → SO, Lead → Customer, PR → PO converts  
- [x] Rental overlap guard + billing calculator + calendar **list** API  
- [x] In-app `Notification` + `AuditLog` + `Document`  
- [x] Company + manufacturing/rental/services dashboards  
- [x] GST invoice/quotation PDF generators  
- [x] Topbar search shell (AI mode); normal unified search still thin  

### Missing / partial — implementation checklist

#### Phase A — Essential usability

- [x] Shared autofill select + form draft APIs (`AutofillSelect`, `/workspace/drafts`)  
- [x] Drafts / preferences foundation (`FormDraft`, `Preferences` UI mode/locale APIs)  
- [x] Guided workflow stepper component (`WorkflowStepper`) — wire on Customer 360  
- [x] Customer 360 detail + activity timeline (`/customers/:id`, `/customers/:id/profile`)  
- [x] Global search API + Cmd/Ctrl+K palette (non-AI)  
- [x] Quick-create header menu (permission-filtered)  
- [x] Dashboard preference APIs (`UserDashboardPreference`)  
- [x] My Workspace + `UserTask` centre  
- [x] Central Approval Inbox (aggregate existing approve endpoints)  
- [x] Notification centre groups, read/snooze, preferences  
- [ ] Convert / Next Action on every transactional detail page (partial — Customer 360 next action)  
- [ ] Conditional field packs on all module forms (component ready; deepen per form)  

#### Phase B — Operational productivity

- [x] Barcode/QR fields + generate/scan (no auto stock post)  
- [x] Visual rental calendar (day/week/month)  
- [x] Production operator screen  
- [x] Service engineer mobile field UI (complete/sign-off; media deepen later)  
- [x] Material planning from approved BOM (`/production/orders/:id/material-plan`)  
- [x] Document/communication templates + preview  
- [x] Automation Configuration Centre (`AutomationRule` allow-list) + reorder seed rule  
- [x] Smart `DataTable` + saved list-view APIs  
- [x] `MaterialReservation` model + inventory barcode/expiry fields  
- [ ] Engineer assignment suggestions ranking UI  
- [ ] Purchase last-rate / preferred-vendor panel polish  

#### Phase C — Optional AI (extend existing AI module)

- [x] Context-aware assistant (module from route) + security prompt hardening  
- [x] AI admin settings + usage (`/ai/settings`, `/ai/usage`) — keys stay server-only  
- [x] Management insights panel (fact / rule / AI labels)  
- [x] Existing extract/chat/search/assist retained (draft-only)  
- [ ] Extract → side-by-side draft populate wizard (API exists; UI deepen)  
- [ ] Vendor quotation AI compare (needs RFQ models)  
- [ ] Voice-to-text provider wiring  
- [ ] NL → report builder config  

#### Phase D — Advanced usability

- [x] EN / HI / GU message catalog foundation (`lib/i18n/messages.ts` + locale preference API)  
- [x] Simple vs Advanced mode preference API (`User.uiMode`)  
- [x] AI admin budgets/retention toggles  
- [x] Help centre + seeded articles  
- [ ] Custom report builder UI  
- [ ] Full UI string translation coverage across all pages  

### New DB entities (only when phase needs — prefer extend)

| Model | Phase | Notes |
|-------|-------|-------|
| `NumberSeries` | A/P2 | Already planned |
| `FormDraft` | A | Optional server drafts |
| `UserTask` | A | Distinct from `ProjectTask` |
| `UserFavourite` / `UserDashboardPreference` / `SavedListView` | A–B | UX prefs |
| `ApprovalRequest` | A | Optional façade; else aggregate queries |
| `NotificationPreference` | A | Extend notifications |
| `DocumentTemplate` | B | Comms/PDF bodies |
| `MaterialReservation` | B | Planning |
| `AutomationRule` / `AutomationExecution` | B | See AUTOMATION_RULES |
| `HelpArticle` | D | Help centre |
| `SavedReport` | D | Report builder |
| `AiSettings` / budget | D | Secrets stay server-side |
| Barcode/QR columns | B | On item, equipment, locations, orders, job cards |

### Guardrails (every phase)

1. Do not rebuild CRM/Mfg/Rental/Service/Finance modules.  
2. Calculations, tax, stock, workflow = **code**, not LLM.  
3. AI off ⇒ ERP acceptance criteria still pass.  
4. AI never approves, pays, posts stock, dispatches, or sends external messages alone.  
5. Scanning / extraction never auto-posts inventory or accounts.  
6. After each slice: permissions, validation, calculation, and regression smoke tests.
