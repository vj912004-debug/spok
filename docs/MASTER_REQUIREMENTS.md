# Master requirements

Target: Sumesh Petroleum ERP 360° AI, one integrated application for manufacturing, equipment rental and technical services.

The full requirement text was supplied in the transformation request, sections 1–62. This file records the requirements as tracked scope and the rules that govern implementation. Status is recorded in `docs/FEATURE_GAP_ANALYSIS.md`, `docs/FORM_IMPLEMENTATION_TRACKER.md` and `docs/IMPLEMENTATION_PROGRESS.md`.

## Scope

| Area | Required scope |
|---|---|
| Business verticals | Manufacturing, equipment rental, technical services, including combined projects |
| Commercial | CRM, sales, quotations, customer PO, sales orders, proforma invoices, contracts |
| Operations | Engineering, purchase, inventory, production, quality, dispatch |
| Rental | Availability, reservation, contracts, deployment, billing, return, deposits, maintenance |
| Service | Inquiries, quotations, orders, job cards, readings, completion, billing, warranty, AMC |
| Finance | Double-entry accounting, taxes, receivables, payables, reconciliation, statements |
| People | HR, attendance, leave, payroll, tasks |
| Intelligence | Claude assistant, knowledge assistant, automation |
| Communication | Gmail, WhatsApp Business, Google Calendar, Google Drive, optional Outlook |
| Access | Customer portal, vendor portal, role permissions |
| Mobility | Responsive interface and selective offline drafts |
| Migration | Existing application data and authorised client exports from ST/Shanti ERP and Tally.ERP 9 |

## Binding rules

1. Extend the existing application. Do not create a disconnected application or duplicate working modules.
2. Preserve the existing technology stack: Next.js, NestJS, Prisma and PostgreSQL.
3. Preserve historical records and audit trails. Use additive migrations.
4. Preserve the 123-module catalogue and permissions model. Keep earlier catalogue records accessible.
5. Track the 350 smart brief IDs in the registry documents under `docs/legacy/`.
6. AI assists only. It must not invent GST, stock or money, bypass approvals, post payments, approve critical transactions, change finalized accounting entries or overwrite approved BOMs.
7. A proforma invoice is a payment request and does not post sales revenue.
8. Every posted journal must balance. Posted entries change through reversals and adjustments.
9. Financial postings, stock confirmation and confirmed rental reservations require server validation.
10. External integrations are reported as connected only when credentials are configured and verified.
11. A feature is complete only when frontend, backend, database, permissions and tests support it.
12. Enter once, use everywhere: reuse approved master data and carry document data forward.
13. Client and accountant acceptance is required before production replacement of legacy systems.

## Navigation requested

Dashboard, My Workspace, CRM, Sales, Purchase, Inventory, Engineering, Manufacturing, Quality, Rental, Services, Dispatch, Accounts, HR, Tasks, Communications, Reports, AI Assistant, Integrations, Administration, Settings.

Top bar: global search, company selector, branch selector, financial year, quick create, pending approvals, notifications, AI assistant, online/offline status and user profile.

The branch selector is absent because the database has no branch entity.

## Earlier requirement documents

Earlier requirement specifications remain in `docs/legacy/`, including `MASTER_REQUIREMENTS.md`, `ERP_REQUIREMENTS.md`, `FORM_FIELD_SPECIFICATIONS.md` and the feature registries.
