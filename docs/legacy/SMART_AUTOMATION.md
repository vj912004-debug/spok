# Smart Automation & Operational Productivity

**Product:** Sumesh Petroleum Pvt. Ltd. — ERP + CRM  
**Principle:** Rule-based automation first. AI is optional and never replaces authorized ERP workflows.  
**Stack alignment:** Extend `apps/api` Nest modules, `apps/web` UI, `packages/database` Prisma — do not rebuild domains.

---

## 1. Existing vs required

| Capability | Status today | Spec action |
|------------|--------------|-------------|
| Document numbering (`PREFIX-0001` style) | Partial | Extend with `NumberSeries` (already planned) |
| GST / line totals / rental billing calc | Partial | Keep services; enrich UI |
| Stock updates on GRN / stock txns | Partial | Keep; add reservation & scan-assisted flows |
| Quotation → Sales Order convert | Exists | Reuse pattern for all document chains |
| Lead → Customer convert | Exists | Reuse |
| PR → PO convert | Exists | Reuse; add RFQ → VendorQuote → PO |
| Rental overlap block + billing calculator | Partial | Keep; add dispatch/return, calendar depth |
| Approvals (quote, BOM, leave, PO) | Scattered | Keep endpoints; add **central approval inbox** |
| Notifications | Partial | Enrich centre, preferences, rule triggers |
| Dashboards (company + vertical) | Partial | Role-personalized widgets |
| Barcode / QR | **Missing** | New shared scanning + code generation |
| Operator / engineer simplified UIs | **Missing** | New focused screens |
| Automation rule engine | **Missing** | New admin module (validated actions only) |
| Material planning from BOM | Thin | Extend production service |
| Saved filters / smart tables | Thin | Shared list-page component |
| Document templates | Thin (PDF quote/invoice) | Expand template library |
| Task / workspace centre | **Missing** | New (do not confuse with `ProjectTask`) |

---

## 2. Three automation layers (reference)

| Layer | Name | Engine | AI required? |
|-------|------|--------|--------------|
| 1 | Standard ERP Automation | Rules, workflows, calculations | No |
| 2 | Smart User Experience | Forms, search, shortcuts, dashboards | No |
| 3 | Optional AI Assistance | See `docs/AI_ASSISTANCE.md` | Yes (optional) |

This document covers **Layer 1** plus operational Layer-2 features that reduce workload (barcode, calendars, operator screens, document conversion, dashboards, tasks, approvals). Pure UX patterns live in `docs/USER_EXPERIENCE.md`. Rule schema lives in `docs/AUTOMATION_RULES.md`.

---

## 3. Feature catalogue

Each feature uses the same definition template.

### Template fields

- **Module / Role / UI / Backend / DB / Trigger / Input / Output / Permissions / Validation / Errors / Tests**

---

### F-SA-01 — Document conversion chain (no repeated entry)

**Applicable modules:** CRM, Sales, Purchase, Manufacturing, Rental, Services, Finance  
**User roles:** Sales, Purchase, Production, Rental, Service, Accounts (per permission)  
**UI:** Detail page **Convert / Create next** action group (e.g. Convert to Quotation, Create PO, Create GRN, Create Job Card, Create Invoice)  
**Backend:** Extend existing convert services (`quotations.convertToSalesOrder`, `leads.convertToCustomer`, `purchase` PR→PO); add converters for missing links  
**Database:** Preserve source FKs on target docs (`quotationId`, `salesOrderId`, `purchaseRequisitionId`, …); add missing FKs when phase needs them — no parallel masters  
**Trigger:** User clicks convert on eligible status  
**Input:** Source document id; optional line selection / remaining qty  
**Output:** Draft or confirmed next document; source marked converted/partially converted; audit log  
**Permissions:** Target module `CREATE` (+ source `VIEW`); approvals unchanged  
**Validation:** Status gate; remaining qty > 0; prevent duplicate full conversion; GST/customer consistency  
**Error handling:** `400` with field reasons; preserve source; no partial silent commits  
**Tests:** Quote→SO copies lines; second convert blocked; partial qty remaining; unauthorized role denied  

**Chains to implement (reuse data once entered):**

| Chain | Steps |
|-------|--------|
| Sales | Enquiry/Lead → Quotation → Sales Order → Delivery → Invoice |
| Purchase | PR → RFQ → PO → GRN → Vendor Bill |
| Rental | Enquiry → Quotation → Booking → Contract → Dispatch → Invoice → Return |
| Service | Request → Quotation → Order → Job Card → Report → Invoice |
| Mfg | SO → Production Order → Material Issue → QC → FG → Dispatch → Invoice |

---

### F-SA-02 — Automatic field population (masters → forms)

**Modules:** All transactional forms  
**Roles:** Any user with CREATE/EDIT on the form  
**UI:** Shared `SmartForm` / searchable select onChange handlers  
**Backend:** `GET /customers/:id`, `/vendors/:id`, `/products/:id`, `/equipment/:id`, `/hr/employees/:id` (enrich payloads if thin)  
**DB:** Use existing master fields; add missing attributes only when required  
**Trigger:** Master record selected  
**Input:** Master id  
**Output:** Autofilled form section (GSTIN, addresses, UOM, HSN, rates, stock, skills, etc.) — user may override  
**Permissions:** Master `VIEW`  
**Validation:** Do not overwrite user-edited fields without confirm if dirty  
**Errors:** Soft warn if master incomplete  
**Tests:** Select customer fills GSTIN/address; item fills HSN/tax/stock; override persists  

---

### F-SA-03 — Automatic calculations & postings (rule-based)

**Modules:** Sales, Purchase, Inventory, Rental, Finance, Production  
**Roles:** Document owners; postings only after authorized confirm  
**UI:** Live totals; review summary before submit  
**Backend:** Existing GST/rental billing/stock services — keep as **code**, never LLM  
**DB:** Existing money/qty columns  
**Trigger:** Line change; status → APPROVED / POSTED  
**Input:** Lines, tax regime, rates, dates  
**Output:** Taxable, CGST/SGST/IGST, grand total; stock txns; optional journal draft (when CoA exists)  
**Permissions:** Module EDIT/APPROVE as today  
**Validation:** Non-negative qty; GST consistency; stock not negative unless policy allows  
**Errors:** Block post; show field errors  
**Tests:** Interstate IGST; rental duration charges; GRN increases stock only after confirm  

---

### F-SA-04 — Material planning from BOM

**Module:** Manufacturing / Production  
**Roles:** Production Manager/Supervisor, Purchase (view shortages)  
**UI:** Production order planning panel — requirements, available, reserved, incoming, shortage, suggested PR, estimated material cost  
**Backend:** `ProductionPlanningService` (new helper under `production/`) using approved BOM  
**DB:** Existing `Bom`, `BomComponent`, `InventoryItem`, PO open qty; optional `MaterialReservation`  
**Trigger:** Production qty entered / order planned  
**Input:** Product id, qty, warehouse  
**Output:** Requirement matrix + shortage list + draft PR suggestion (not auto-created unless rule + permission)  
**Permissions:** `production:view` / `production:edit`; PR create needs `purchase:create`  
**Validation:** Approved BOM required; superseded BOM rejected  
**Errors:** Clear “no approved BOM” message  
**Tests:** Qty×BOM = requirements; reserved stock excluded; shortage flagged  

---

### F-SA-05 — Smart production planning board

**Module:** Production  
**Roles:** Production Manager  
**UI:** Capacity / workload view (machines, work centres, conflicts, ETA)  
**Backend:** Aggregate work orders + equipment status  
**DB:** `ProductionOrder`, `WorkOrder`, machine/equipment status; `MaintenanceOrder` when added  
**Trigger:** Plan / reschedule action  
**Input:** Candidate dates, work centre  
**Output:** Conflict warnings; estimated completion; manager **confirms** schedule  
**Permissions:** `production:edit` / `approve`  
**Validation:** No silent overwrite of released orders  
**Tests:** Overlapping load shows conflict; confirm persists dates  

---

### F-SA-06 — Production operator screen (Simple Mode)

**Module:** Production  
**Roles:** Production Supervisor / operators (EMPLOYEE + production permissions)  
**UI:** `/production/operator` — today’s jobs, PO#, product, instructions, planned/completed/rejected qty; Start / Pause / Resume / Report Problem / Complete  
**Backend:** Subset of production/work-order APIs  
**DB:** Existing work order status fields; extend if pause reason missing  
**Trigger:** Operator opens screen / scans production QR  
**Input:** Qty, status action, problem note  
**Output:** Updated work order; timeline event  
**Permissions:** Narrow production EDIT; hide costing/finance  
**Validation:** Cannot complete over planned without reason policy  
**Errors:** Offline draft local until sync (Phase B); server rejects invalid status  
**Tests:** Operator cannot open full ERP menus for job update; status transitions enforced  

---

### F-SA-07 — Intelligent rental availability search

**Module:** Rental  
**Roles:** Rental Manager / Sales  
**UI:** Availability search form + results  
**Backend:** Extend rentals availability query (exclude conflicting bookings, maintenance, unavailable)  
**DB:** `RentalEquipment`, `RentalBooking`, future maintenance  
**Trigger:** Search submit  
**Input:** Category, capacity, dates, location, specs, ownership  
**Output:** Available equipment list with rates  
**Permissions:** `rental:view`  
**Validation:** End ≥ start; min rental period  
**Tests:** Booked asset excluded; available asset returned  

---

### F-SA-08 — Rental calendar (visual)

**Module:** Rental  
**Roles:** Rental team  
**UI:** Upgrade `/rental-calendar` from table list → day/week/month visual calendar  
**Backend:** Existing `/rentals/calendar/events` — enrich payload  
**DB:** Bookings + maintenance windows  
**Trigger:** View load / filter  
**Input:** Date range, equipment filter  
**Output:** Available / reserved / active / overdue / maintenance colour states  
**Permissions:** `rental:view`  
**Tests:** Overdue highlighted; view switch works on mobile  

---

### F-SA-09 — Automatic rental calculations

**Module:** Rental / Rental billing  
**Roles:** Rental, Accounts  
**UI:** Billing panel on booking/agreement  
**Backend:** Keep `rental-billing` service — extend late/extension/deposit/operator/transport  
**DB:** Agreement charge fields  
**Trigger:** Dates/rates change  
**Input:** Duration, rate card, extras  
**Output:** Estimate + GST + payable (draft until approved invoice)  
**Permissions:** `rental:edit` / `finance:create` for invoice  
**Tests:** Min period enforced; GST matches finance rules  

---

### F-SA-10 — Smart rental / AMC / stock alerts (rule-based)

**Modules:** Rental, Inventory, Services, Finance  
**Roles:** Relevant executives + managers  
**UI:** Notification centre + optional dashboard widgets  
**Backend:** Scheduler + `AutomationRule` actions → `Notification`  
**DB:** `Notification`; `AutomationRule` (see AUTOMATION_RULES)  
**Trigger:** Cron / status change (due return, reorder level, AMC due, certificate expiry)  
**Input:** Rule config  
**Output:** In-app (and later email/WhatsApp if credentials) notifications + optional tasks  
**Permissions:** Admin configures; recipients need module VIEW  
**Validation:** Deduplicate alerts (same entity+rule+day)  
**Tests:** Stock below reorder creates one alert; duplicate suppressed  

---

### F-SA-11 — Service request context panel

**Module:** Services  
**Roles:** Service Manager / Engineer  
**UI:** On customer select — registered equipment, prior complaints, warranty, AMC, prior engineers  
**Backend:** Aggregate from `ServiceRequest`, `JobCard`, `AmcContract`, equipment links  
**DB:** Existing + customer–equipment links if missing  
**Trigger:** Customer selected on service form  
**Input:** Customer id  
**Output:** Context sidebar (read-only)  
**Permissions:** `service:view`  
**Tests:** AMC coverage shown when active  

---

### F-SA-12 — Smart engineer assignment suggestions

**Module:** Services  
**Roles:** Service Manager confirms  
**UI:** Suggested engineers list with reasons (skills, certs, load, location, prior equipment)  
**Backend:** `EngineerSuggestionService`  
**DB:** Employee skills/certs (extend HR), job card assignments, leave  
**Trigger:** Assign engineer action  
**Input:** Job requirements, site, date  
**Output:** Ranked suggestions — **manager picks**  
**Permissions:** `service:edit` / `approve`  
**Tests:** On-leave engineer not suggested; manager override allowed  

---

### F-SA-13 — Mobile engineer interface

**Module:** Services  
**Roles:** Service Engineer  
**UI:** `/services/field` mobile-first — today’s jobs, directions, start/pause, spares, photo, voice note, signature, complete  
**Backend:** Job card + document upload + signature storage  
**DB:** Job card status; `Document` attachments; signature blob/path  
**Trigger:** Engineer opens field app  
**Input:** Status actions, media, notes  
**Output:** Updated job card draft → submit for verification  
**Permissions:** Own assigned jobs EDIT  
**Validation:** Complete requires signature/checklist per policy  
**Tests:** Cannot complete another engineer’s job; media linked to entity  

---

### F-SA-14 — Purchase automation signals

**Module:** Purchase / Inventory / Production  
**Roles:** Purchase Manager/Executive, Store  
**UI:** Shortage / reorder widgets; item history (last rate, date, preferred vendor, delivery performance)  
**Backend:** Aggregations on PO/GRN/Vendor  
**DB:** Existing purchase + inventory  
**Trigger:** Dashboard load / item select  
**Input:** Item id  
**Output:** Suggestions (not auto-PO)  
**Permissions:** `purchase:view`  
**Tests:** Preferred vendor from history; pending qty visible  

---

### F-SA-15 — Barcode / QR generation & scanning

**Modules:** Inventory, Rental, Production, Services, Assets  
**Roles:** Store, Rental, Production, QC, Logistics  
**UI:** Scan button (camera / wedge scanner); print QR labels  
**Backend:** `BarcodeService` — generate codes; resolve scan → authorized detail URL/API  
**DB:** `barcode` / `qrCode` fields on Item, Equipment, Warehouse location, ProductionOrder, JobCard, FixedAsset  
**Trigger:** Generate label; scan event  
**Input:** Entity type + id / raw code  
**Output:** Entity preview — **never auto-posts stock**  
**Permissions:** Entity VIEW; generate needs EDIT  
**Validation:** Unique codes; unknown scan → friendly error  
**Tests:** Scan equipment opens detail; scan does not create stock txn  

---

### F-SA-16 — Inventory smart ops

**Module:** Inventory  
**Roles:** Store Manager / Employee  
**UI:** Location search, reservation, quick verification, low/excess/expiry/slow-moving reports  
**Backend:** Extend inventory + reports  
**DB:** Location, batch/serial, reservation tables as needed  
**Trigger:** User action / reorder cron  
**Input:** Filters, scan codes  
**Output:** Stock views + alerts  
**Permissions:** `inventory:view/edit`  
**Tests:** Reservation reduces available for planning; verification does not post adjustment without confirm  

---

### F-SA-17 — Finance smart assistance (non-AI)

**Module:** Finance  
**Roles:** Accounts Manager  
**UI:** Ageing, allocation helper, duplicate invoice warning, bank import + suggested matches  
**Backend:** Finance services — calculations in code  
**DB:** Invoice, Payment; future CoA/journals; bank statement import table  
**Trigger:** Payment entry / import  
**Input:** Invoice refs, statement rows  
**Output:** Suggestions for allocation/reconcile — user confirms  
**Permissions:** `finance:*`  
**Hard rule:** No auto money transfer / auto journal post without approval workflow  
**Tests:** Duplicate vendor bill warning; allocation cannot exceed outstanding  

---

### F-SA-18 — HR self-service shortcuts

**Module:** HR  
**Roles:** Employee + HR Manager  
**UI:** Employee dashboard — attendance summary, leave balance, claim expense, cert expiry reminders  
**Backend:** Existing leave/attendance; payroll later  
**DB:** Existing + document expiry fields  
**Trigger:** Login / cron for expiry  
**Input:** Leave/expense forms  
**Output:** Requests pending approval  
**Permissions:** Own records VIEW; HR broader  
**Tests:** Employee cannot see others’ salary fields  

---

### F-SA-19 — Role-based personalized dashboards

**Modules:** Dashboard  
**Roles:** Director, Sales, Production, Rental, Service, Store, Accounts, Employee (see §15 of master UX)  
**UI:** Widget grid per role; user can show/hide authorized widgets  
**Backend:** Extend `/dashboard/*`; add `GET /dashboard/me` composing role widgets  
**DB:** Optional `UserDashboardPreference`  
**Trigger:** Login / home  
**Input:** Date range, vertical filters  
**Output:** Live KPIs only (no hardcoded fake numbers)  
**Permissions:** Widget data filtered by RBAC  
**Tests:** Store user does not see payroll; director sees approvals pending  

---

### F-SA-20 — My Workspace & Task Centre

**Modules:** Cross-cutting  
**Roles:** All employees  
**UI:** `/workspace` — Pending, Today, Upcoming, Overdue, Approvals, Assigned, Recent, Favourites, Saved reports, Drafts  
**Backend:** `WorkspaceService` / `UserTask`  
**DB:** **New** `UserTask` (distinct from `ProjectTask`); links `module`, `entityType`, `entityId`  
**Trigger:** Workflow rules create tasks (PR approved → purchase task, etc.)  
**Input:** Task metadata  
**Output:** Task list with deep links  
**Permissions:** Own tasks; managers see team if permitted  
**Tests:** Approving PR creates purchase task; completing task does not alter source doc status alone  

---

### F-SA-21 — Central Approval Inbox

**Modules:** Cross-cutting  
**Roles:** Managers with APPROVE permissions  
**UI:** `/approvals` — unified queue  
**Backend:** `ApprovalsService` aggregating pending quotes, POs, leaves, BOM, future journals, etc.  
**DB:** Prefer query of source docs; optional `ApprovalRequest` façade table for comments/history  
**Trigger:** Document submitted for approval  
**Input:** Approve / Reject / Request changes / Comment  
**Output:** Calls **existing** approve endpoints — AI never approves  
**Permissions:** Per-document APPROVE  
**Tests:** Sales manager cannot approve PO; reject stores comment  

---

### F-SA-22 — Smart notification centre

**Modules:** Notifications  
**Roles:** All  
**UI:** Upgrade bell → grouped Urgent / Approvals / Tasks / Reminders / Info  
**Backend:** Extend notifications module — read, snooze, preferences, daily summary job  
**DB:** Extend `Notification` (category, snoozeUntil, priority); `NotificationPreference`  
**Trigger:** Events + rules  
**Input:** User preference  
**Output:** In-app list; deep link to record  
**Permissions:** Own notifications  
**Tests:** Mark read; snooze hides until time; no duplicate same-day alert  

---

### F-SA-23 — Document & communication templates

**Modules:** CRM, Purchase, Rental, Service, Finance  
**Roles:** Users with PRINT/CREATE on module  
**UI:** Template picker + preview before send  
**Backend:** Template renderer using ERP data; existing PDF generators  
**DB:** `DocumentTemplate` (name, channel, body, module)  
**Trigger:** User selects template  
**Input:** Entity id  
**Output:** Filled draft (email/WhatsApp/PDF) — send only via existing messaging flows  
**Permissions:** Module VIEW + communication channel rights  
**Tests:** Preview shows customer name; send skipped without credentials (current behaviour)  

---

### F-SA-24 — Guided workflow & Next Action

**Modules:** Sales, Purchase, Mfg, Rental, Service  
**Roles:** Document participants  
**UI:** Stage stepper on every important detail page + **Next Action** button  
**Backend:** `WorkflowDefinition` map per document type (status machine already partial in quotations)  
**DB:** Status enums; optional workflow metadata JSON  
**Trigger:** Detail page load  
**Input:** Current status + role  
**Output:** Completed/current/pending stages; allowed next actions only  
**Permissions:** Action buttons gated by status + RBAC  
**Tests:** Convert hidden after converted; Next Action matches role  

---

### F-SA-25 — Transaction timeline (360 activity)

**Modules:** Customer, Order, Contract, Job Card, etc.  
**Roles:** Users with entity VIEW  
**UI:** Timeline tab on detail/360 pages  
**Backend:** Compose `AuditLog` + `Activity` + status changes + documents  
**DB:** Existing `AuditLog` / `Activity`; ensure convert/approve write audit  
**Trigger:** Entity events  
**Input:** Entity type/id  
**Output:** Chronological events with employee, links, comments, attachments  
**Permissions:** Entity VIEW  
**Tests:** Quote approve appears; related doc link opens  

---

### F-SA-26 — Unified 360° record views

**Modules:** Customer, Equipment, Product, Project  
**Roles:** Per module VIEW  
**UI:** Detail routes e.g. `/customers/[id]` (already planned), equipment/product/project 360  
**Backend:** Profile aggregate endpoints (`GET /customers/:id/profile`, etc.)  
**DB:** Relations already mostly present  
**Trigger:** Open detail  
**Input:** Id  
**Output:** Tabs: masters, vertical history, finance, comms, docs, timeline  
**Permissions:** Section-level RBAC (hide salary, hide cost if unauthorized)  
**Tests:** Customer 360 shows rental + service + invoices; finance hidden without permission  

---

### F-SA-27 — Report builder (authorized)

**Modules:** Reports  
**Roles:** Managers with `reports:export`  
**UI:** `/reports/builder` — columns, filters, group, chart, save  
**Backend:** Whitelisted report APIs only — **no raw SQL from UI**  
**DB:** `SavedReport`  
**Trigger:** User builds/saves  
**Input:** Config JSON  
**Output:** Tabular/chart + export  
**Permissions:** `reports:view/export`  
**Tests:** Disallowed entity rejected; saved report reloads  

---

### F-SA-28 — Automation Configuration Centre

See full schema and allowed actions in `docs/AUTOMATION_RULES.md`.

**UI:** `/admin/automations`  
**Roles:** SUPER_ADMIN, ADMIN, DIRECTOR  
**Backend:** `AutomationModule`  
**Hard rule:** Predefined actions only — no arbitrary code execution  

---

## 4. Shared reusable components / services

| Name | Layer | Used by |
|------|-------|---------|
| `SmartForm` + autofill hooks | Web | All modules |
| `DocumentConvertButton` | Web | Detail pages |
| `WorkflowStepper` + `NextActionBar` | Web | Detail pages |
| `ActivityTimeline` | Web | 360 views |
| `DataTable` (filters, columns, saved views) | Web | List pages |
| `ApprovalInbox` | Web + API | Managers |
| `Workspace` / `UserTask` | Web + API | All |
| `BarcodeService` | API | Inventory, rental, production, service |
| `NotificationCentre` | Web + API | All |
| `TemplateService` | API | Comms + PDFs |
| `MaterialPlanningService` | API | Production / purchase |
| `EngineerSuggestionService` | API | Services |

---

## 5. Implementation phases (map to master Phases A–D)

| Phase | Features |
|-------|----------|
| **A — Essential usability** | F-SA-01, 02, 03, 19, 20, 21, 22, 24, 25, 26 (customer first); mobile responsiveness |
| **B — Operational productivity** | F-SA-04–16, 18, 23, 28; visual rental calendar; operator + engineer UIs; barcodes |
| **C — Optional AI** | Documented in `AI_ASSISTANCE.md` (build on these foundations) |
| **D — Advanced** | F-SA-27 depth, multilingual/simple mode (UX doc), AI admin, performance |

---

## 6. Acceptance (automation)

- Calculations, stock, tax, and workflow transitions work with **AI disabled**.
- Convert never requires re-typing master data already on the source document.
- Scanning never posts inventory without an explicit confirmed transaction.
- Approvals and money movement require human authorization via existing workflows.
- Operator and engineer screens allow daily work without navigating the full ERP.
