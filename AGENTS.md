# AGENTS.md — Sumesh Petroleum ERP + CRM (v2)

## Product

ERP + CRM for Sumesh Petroleum Pvt Ltd (GSTIN 24ABACS2821F1ZT) and the older proprietary firm
(GSTIN 24AHLPS7551A1ZC): manufacturing, rental and service of transformer-oil filtration machines.
Monorepo: `apps/web` (Next.js), `apps/api` (NestJS), `packages/database` (Prisma/Postgres), `packages/domain`
(pure business rules shared by API and web). The plan and decisions are in `docs/PHASE0_AUDIT.md`; what each
phase delivered is in `docs/BUILD_REPORT.md`. Pre-v2 documents are in `docs/legacy/` (history only).

## How the system is built

- **One document engine.** Every transaction (lead … tax invoice, rental, service, vouchers) is a `Doc` header +
  `DocLine` grid. `packages/domain/src/doc-types.ts` (codes, prefixes, routes), `doc-forms.ts` (fields, grid,
  tax, stock sign) and `conversions.ts` (Convert to…) define them. `apps/api/src/core/doc-engine.service.ts`
  does numbering, status, approvals, convert, cancel/reverse, stock; modules add rules through engine hooks.
- **Masters** (customers, vendors, items, machines, stores) are shared by both companies and defined in
  `packages/domain/src/master-forms.ts`. Documents, number series and books are per company.
- **The web screens are generic**: `/[...slug]` renders any document or master list/record from the registries.
  Add special screens only where a generic one cannot do the job.
- Legacy per-type tables (Quotation, SalesOrder, Invoice…) are kept as an archive; Phase 10 imports them.

## Rules for agents

1. Money and quantities are `Decimal` (decimal.js / Prisma Decimal) — never JS floats. Indian formatting
   (₹1,00,000), dates DD-MM-YYYY on screen, FY April–March.
2. Every schema change is a Prisma migration. Never drop tables or data silently.
3. Documents are cancelled with a reason, never deleted. Cancelling reverses stock and ledger.
4. Business rules live in `packages/domain` (pure, unit-tested) or in engine hooks — not in controllers or React.
5. Permissions are `module:action` codes; the module of a document type is its `module` in `doc-types.ts`.
6. AI assists only: drafts documents, never posts, approves, cancels or sends; respects the user's permissions;
   every request is logged. The Claude API key stays on the server.
7. After UI changes affecting icons/layout, avoid global `svg { height: auto }` (breaks Lucide).
8. Local QA logins (after seed): `admin@sumeshpetroleum.com` / `Admin@123`; sales `rahul.sharma@sumeshpetroleum.com` /
   `Sales@123`; customer portal `portal@gptl.example.com` / `Portal@123`. Dev only.

## Commands

```bash
npm run build                         # domain → database → api → web
npm test                              # domain + api unit tests
npm run db:migrate && npm run db:seed # local database
python3 scripts/smoke-v2.py http://127.0.0.1:4000/api   # end-to-end API smoke test (API must be running)
```

## Keyboard (ST-ERP style)

F2 save · F3 new · F9 convert · Esc back · Ctrl/⌘+K search anything · Ctrl/⌘+P print.
