# Existing ERP audit

Audit date: 22 December 2026. Branch: `transformation/erp-360`.

## Repository state

- The remote `main` branch is at `ae2e175`, “Keep only AI Assistant and Auth, strip ERP and workflow modules”. It does not contain the ERP module source.
- The remote branch `claude/tender-lovelace-3z3s2d` at `214b8ad`, “Phase 10: data import, performance, UI smoke test, deployment guide”, contains the working ERP built through ten phases.
- `transformation/erp-360` was created from `214b8ad`. Transformation changes are uncommitted. No commit or push was made.
- `main` remains available as a recovery point.
- Before transformation changes, the database was exported table by table to `backups/db-2026-12-22-before-transformation`: 129 tables and 3,060 rows. The folder is excluded from Git.
- `docs/BUILD_REPORT.md` records the ten implementation phases and their known gaps. `docs/PHASE0_AUDIT.md` records the earlier audit. Earlier requirement and registry documents are in `docs/legacy/`.

## Technology

| Part | Technology |
|---|---|
| Web | Next.js 16.5.1 App Router, React 19, TypeScript, Tailwind CSS 4, port 3000 |
| API | NestJS 12, TypeScript, port 4000, prefix `/api`, Swagger at `/api/docs` |
| Database | PostgreSQL through Prisma 6.19, database `sumesh_erp` |
| Business rules | `packages/domain`, pure TypeScript with decimal arithmetic |
| Authentication | JWT with Passport; permission guard; company header `x-company-id` |

The stack matches the requested frontend and database choices. Moving the backend to Django is unnecessary.

## Structure

- `apps/web`: pages, layout, shared ERP components.
- `apps/api`: authentication, masters, document engine, sales, purchase, billing, rental, service, finance, engagement, import, AI and workspace modules.
- `packages/database`: Prisma schema, migrations and seed.
- `packages/domain`: document types, form definitions, conversions, tax, stock, ledger and workflow rules.

The document engine stores transactional documents in `Doc` and `DocLine`. There were 46 document types at the start of the transformation, listed in `packages/domain/src/doc-types.ts`. The transformation added TND, STC, STA, SCP, NCR, CAL, POD, PDI, RUS and MNT.

## Database

- 141 Prisma models.
- Earlier tables from the previous application remain, including quotations, sales orders, proforma invoices, invoices, purchase orders, leads, rental agreements, service requests and module catalogue records.
- Two companies: Sumesh Petroleum Pvt Ltd (`SP`) and Sumesh Petroleum proprietary firm (`SPF`).
- 19 active migrations. The earlier consolidated baseline is kept in `packages/database/prisma/migrations_legacy`.
- Migration status: database schema is up to date.

## Working functionality

| Area | Evidence |
|---|---|
| Companies, financial years, numbering | Company selector; numbers such as `SP/QTN/26-27/0001` |
| Masters | Customers, vendors, items, machines, stores; GSTIN validation and duplicate checks |
| CRM and sales | Lead, enquiry, quotation, customer PO, sales order, proforma, receipt; conversions; credit limit; follow-ups; lead import |
| Engineering and purchase | Order BOM, engineering change, MRP shortages, indent, RFQ comparison, purchase order, GRN, purchase bill three-way match |
| Inventory | Stock movements, weighted average, stock balance, reorder, transfers, job-work challans, ITC-04 |
| Manufacturing and quality | Job cards with stages, material cost, incoming QC, FAT, test certificate, rework |
| Dispatch | Packing list, delivery challan, installation and commissioning |
| Rental | Quotation, agreement, reservation with conflict prevention, deposit, dispatch, return, inspection, recurring billing |
| Service | Ticket, quotation, visit report, oil test, AMC, engineer phone screen |
| Accounting | Double-entry postings for approved financial documents, reversals on cancellation, trial balance, profit and loss, ledgers, party statements, ageing, GSTR-1, GSTR-3B, TDS |
| HR | Attendance and leave |
| AI | Assistant with permission-checked read tools and draft proposals that a person confirms |
| Communications | Notifications, document sending by email or WhatsApp in sandbox mode without credentials |
| Import | Opening stock, outstanding balances, open documents and archive of earlier tables, with dry run |

## Partial functionality

- Accounting: purchases are expensed when billed; no inventory account, closing stock adjustment or depreciation.
- Ledger mapping: control-account keys are attached to earlier accounts with different names. See `docs/DATABASE_SCHEMA.md`.
- E-invoice and e-way bill run in sandbox mode. Live GSP access is untested.
- Email and WhatsApp sending run in sandbox mode without credentials.
- Claude assistant reports that the language model is offline without `AI_ENABLED` and `ANTHROPIC_API_KEY`. ERP tool lookups still work.
- Two-factor sign-in uses the earlier demo scheme.
- Phone service screen needs a network connection.
- Customer signature is a typed name.

## Missing functionality

- Branch and factory master.
- Payroll, overtime and salary slips.
- Fixed asset register and depreciation.
- Inventory valuation posting and cost of goods sold.
- Year-end closing entries.
- Gmail mailbox synchronisation, Outlook, Google Calendar, Google Drive and n8n connections.
- WhatsApp inbound messages, templates and task replies.
- Live Tally and ST/Shanti ERP connections.
- Knowledge document upload with embedding retrieval.
- Physical stock count, stock adjustment and scrap documents.
- Tender, drawing, routing, production planning, calibration and proof-of-delivery forms.
- Pre-dispatch rental inspection, rental usage, extension and maintenance forms.

## Duplication

- Earlier tables and current document-engine records describe similar transactions. Earlier records are displayed read-only on history pages and can be copied into a read-only archive through data import.
- Earlier ledger accounts and control accounts overlap by code, which caused the mapping conflicts.

## Security observations

- Backend endpoints use authentication and permission checks.
- Portal accounts are restricted to portal endpoints and to documents of their linked customer or vendor.
- Integration status returns whether credentials are configured and never returns credential values.
- Super administrator bypasses permission checks.
- Production startup requires a strong JWT secret.

## Tests at audit

- Domain: 137 tests passed after transformation additions.
- API: 12 tests passed.
- API and web TypeScript checks passed.
- Performance figures recorded in `docs/BUILD_REPORT.md`: document lists, search, ageing, stock and dashboard summary took 20–110 ms on a database grown to 120,000 documents; dashboard alerts took 1.2 s after optimisation.
