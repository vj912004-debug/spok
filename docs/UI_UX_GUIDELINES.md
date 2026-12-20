# SUMESH ONE — UI/UX Guidelines

**Companion:** `docs/DESIGN_SYSTEM.md` · Requirements: `docs/ERP_REQUIREMENTS.md` Part A  
**Updated:** 2026-12-12

---

## 1. Navigation structure

### Module groups (left sidebar)

| Group | Modules |
|-------|---------|
| Home | My Workspace, Dashboard, Approvals, Notifications |
| Sales | CRM / Leads, Pipeline, Quotations, Sales Orders |
| Supply | Purchase, Inventory, Vendors |
| Manufacturing | Products, BOM, Production, Quality, Dispatch |
| Rental | Fleet / Machines, Bookings, Calendar, Billing |
| Service | Tickets, Job Cards, AMC, Field |
| Finance | Invoices, Payments, Expenses, Accounting, Costing |
| Intelligence | Reports, Insights, Documents, Automations |
| Admin | Users, Roles, Settings, AI Settings |

Favourites + Recent below groups. Collapse to icons with tooltips.

### Top bar always available

Global search / command palette · Quick Create · Vertical · Branch · FY · Approvals · Notifications · AI · Profile.

---

## 2. Dashboard layout plan

### Owner / management

Row 1: Greeting + date range + vertical filter + pending actions strip.  
Row 2: KPI cards (revenue by vertical, profit, receivables, payables, cash) — live API only.  
Row 3: Revenue/profit trends (line) · Vertical mix (donut).  
Row 4: Manufacturing / Rental / Service mini-panels with drill-down links.  
Row 5: Outstanding ageing + activity timeline + AI summary (when enabled).

Empty installation: honest empty states with “Create first customer / lead” CTAs — never fake numbers.

### Role dashboards

Reuse existing `/dashboards/manufacturing|rental|services` routes; apply vertical accent + same KPI card language.

---

## 3. My Workspace

Route: `/workspace` (exists).

Must surface: today’s tasks · assigned work · approvals · deadlines · follow-ups · drafts · favourites · upcoming visits/returns · quick actions · AI tip.

Priority: reduce module-hopping for daily work.

---

## 4. Form component architecture

```
FormShell
  ├─ header (title, record no, status, mode toggle Simple/Advanced)
  ├─ section nav (sticky on large forms)
  ├─ FormSection[] (Basic / Technical / Commercial / Additional)
  │    └─ FormField (label, control, help, error, required *)
  ├─ attachments / AI assist strip
  └─ sticky footer (Draft · Save · Save&New · Submit · Cancel)
```

| Complexity | Container |
|------------|-----------|
| Simple master | Modal ≤ 640px |
| Medium | Drawer or `/new` page |
| Complex (quote, SO, PO, rental contract, job card) | Dedicated page; optional split preview |

Controls map: text, number, currency, %, searchable/multi select, date/range/time, radio, checkbox, toggle, dynamic line table, file/image, barcode/QR, calculated readonly.

Every field definition lives in specs + Zod/DTO — UI never invents validation alone.

---

## 5. Data tables

Standard pattern (evolve `DataTable` / list pages):

1. Toolbar: search, filters, view switcher, export, primary CTA.  
2. Table: sticky header, status badges, row actions menu.  
3. Footer: page size, pagination, selection count.  
4. Saved views: “My pending quotations”, “Overdue returns”, etc. (preferences API).

Views: table default; Kanban (pipeline/tickets/production); calendar (rental/service/follow-ups); cards on mobile.

---

## 6. Record detail

```
RecordHeader: title · ID · status · primary action · Next Action
WorkflowStepper: completed · current · pending
Tabs: Overview | Related | Finance | Documents | Notes | Comms | Approvals | Activity
```

Workflow examples: Enquiry→Quote→Order→Production→Dispatch→Invoice→Payment.

---

## 7. AI surfaces

| Surface | Behaviour |
|---------|-----------|
| FAB / top AI | Opens right panel |
| Explain page/field | Contextual help |
| Form assist | Suggestions beside fields; Accept/Edit/Reject/Apply |
| Document reader | Split: original \| extracted fields |
| Never | Auto-submit, auto-approve, auto-send |

---

## 8. Mobile / PWA

- Large touch targets on field/operator screens.  
- Offline drafts with explicit sync/conflict UI.  
- QR → Machine 360.  
- Same tokens; simplified chrome.

---

## 9. Microcopy & empty states

- Errors: actionable (“Credit limit exceeded — request Accounts override”).  
- Empty: one primary next step.  
- Confirm destructive/financial actions.  
- Unsaved changes warning on navigate.

Languages: EN first; HI/GU progressive (UI strings + AI).

---

## 10. Do / Don’t

**Do:** reuse shell; remap tokens; information density; live data; permission-aware search.  
**Don’t:** multi-colour card rainbows; fake KPIs; hidden-button-only security; AI auto-posting; copy Linear/Stripe layouts.
