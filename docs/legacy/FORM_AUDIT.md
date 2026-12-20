# Form Audit — Sumesh Petroleum ERP

**Date:** 2026-12-12  
**Stack:** Next.js (`apps/web`) + NestJS (`apps/api`) + Prisma/PostgreSQL (`packages/database`)  
**Pattern today:** Most modules use **list page + small create modal** (5–10 fields). Detail/edit pages are rare (Customer 360 exists).  
**Verdict:** Forms are insufficient for industrial ERP. Expand via shared form system + safe schema migrations — do not rebuild modules.

---

## 1. Technology & patterns

| Layer | Finding |
|-------|---------|
| UI forms | Inline `useState` + modal in `page.tsx`; shared `Input`/`Button` only |
| Validation | Nest `class-validator` DTOs; frontend mostly HTML `required` |
| Dropdowns | Hardcoded `<select>` or raw ID text inputs in many places |
| Document numbers | Server `generateCode()` — keep |
| Approvals | Scattered endpoints; Approval Inbox aggregates |
| Mock/placeholder | Some list cells reuse generic amount fields; AI optional |

---

## 2. Existing create/edit surfaces (Add / Create / Edit)

| Module route | Form type | Existing fields (summary) | Gap vs industrial |
|--------------|-----------|---------------------------|-------------------|
| `/products` | **Full-page tabs** | Industrial product master | Docs/related summaries still thin |
| `/customers` | **Wide modal** | Commercial + contacts + copy ship | Multi-address table / docs upload next |
| `/customers/[id]` | Detail 360 | Read-only profile | Need Edit full form |
| `/leads` | **Wide modal** | Contact, verticals, follow-up, dup hint | Convert actions on list next |
| `/vendors` | **Wide modal** | Address, terms, gated bank | MSME / rating / docs next |
| `/quotations` | **Wide modal** | GST lines, freight, MasterSelect | Approve/send/PDF UI next |
| `/sales-orders` | **Wide modal** | Quote autofill, delivery date | Partial delivery qty UI next |
| `/bom` | **Wide modal** | Material table + cost summary | Ops routing table deferred |
| `/production` | Modal | productId, qty, notes | Need plan refs, warehouses, materials |
| `/quality` | Modal | basic inspection | Need parameter table |
| `/equipment` | **Tabbed modal** | Tech, pricing, maintenance | Photos/docs tabs next |
| `/rentals` | **Wide modal** | Rates, deposit, availability check | Dedicated dispatch/return forms next |
| `/rental-billing` | Calculator | rates | Need invoice allocation UX |
| `/service-requests` | **Wide modal** | Site, warranty/AMC, MasterSelect | Engineer assign UI deepen |
| `/settings` | **Full page** | Company master via settings keys | Logo/cheque upload next |
| `/job-cards` | Modal | request link | Need labour/spares/completion tabs |
| `/amc` | Modal | basic contract | Need coverage tables |
| `/purchase` | Tabs modal | PR/PO/GRN minimal lines | Need RFQ, comparison, full GST |
| `/inventory` | Modal | name, warehouse, qty | Need item master depth |
| `/invoices` | Modal | basic GST invoice | Need allocation, advances |
| `/payments` | Modal | amount basic | Need multi-invoice allocation |
| `/expenses` | Modal | category, amount | Need cost centre, attachments |
| `/hr` | Tabs | employee/leave/attendance thin | Need full employee tabs, payroll later |
| `/logistics` | Tabs | vehicle/driver/trip | Need challan depth |
| `/projects` | Modal | name, dates | Need milestones UI |
| `/contracts` | Modal | commercial thin | Link rental/AMC |
| `/documents` | Upload list | file metadata | Need expiry, versions UI |
| `/users` | Modal | name, email, role, password | Need branch/vertical access |
| `/roles` | List | read-mostly | Permission matrix editor |
| `/settings` | Key/value | company keys | Full company master form |
| `/settings/ai` | Form | AI toggles | OK for Phase |
| `/automations` | Form | rule create | OK scaffold |
| Operator / Field | Action screens | status actions | Not master forms |

**Missing first-class forms (no dedicated UI yet):** Enquiry, Follow-up (Activity API exists), RFQ, Vendor Quote Compare, Material Issue/FG Receipt, Scrap, Rental Dispatch/Return/Extension/Deposit/Damage, Service Quotation/Order/Site Visit/Completion, CoA/Journal/Bank Rec, Payroll, Report filters as reusable form, Branch master.

---

## 3. Database vs form gaps (high priority)

| Area | Exists in Prisma | Missing / thin for forms |
|------|------------------|--------------------------|
| Product | code, name, category, model, uom, hsn, gst, costs, barcode | manufacturer, brand, subcategory, tech JSON, min price, reorder, warehouse defaults, tracking flags |
| Customer | addresses, contacts, terms | pan, tradeName, customerType, creditDays, multi shipping sites |
| Lead | CRM basics | alternateMobile, whatsapp, designation, companySize, expectedClose |
| RentalEquipment | rates, serial, status | manufacturer, ownership, deposits, cert dates (partial) |
| QuotationLine | qty, price, discount | HSN per line, CGST/SGST/IGST splits |
| Enquiry | **no model** | Need `Enquiry` or use Lead+Activity |
| RFQ / VendorQuote | **planned, missing** | Phase purchase |
| CoA / Journal | **missing** | Phase finance |
| Payroll | deferred | HR later |

---

## 4. Hardcoded / weak UX findings

- Product create: no category dropdown wired in UI (API supports `categoryId`).
- Many forms ask for raw UUIDs (`customerId`, `productId`) instead of searchable selects.
- No unsaved-changes guard on most modals.
- No Save as Draft / Save and New pattern.
- Cost/margin fields shown without permission gating in product modal.
- Equipment/rental forms far below master rental tabs.
- Settings is key/value, not structured Company Master.

---

## 5. Implementation approach

1. Ship **Form Design System** (`apps/web/src/components/forms/*`).  
2. Safe migrations adding columns/JSON tech specs — no data loss.  
3. Replace thin modals with **full-page / wide drawer** forms by phase.  
4. Keep existing list APIs; extend DTOs; autofill from masters.  
5. Track status in `FORM_IMPLEMENTATION_CHECKLIST.md`.

---

## 6. Related docs

- `FORM_FIELD_SPECIFICATIONS.md` — field-level specs (Product + CRM first; others summarized by module).  
- `FORM_IMPLEMENTATION_CHECKLIST.md` — live status.  
- `SMART_AUTOMATION.md` / `USER_EXPERIENCE.md` — automation & UX layers.
