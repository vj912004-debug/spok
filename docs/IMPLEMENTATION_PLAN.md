# Implementation plan

Work proceeds in dependency order on branch `transformation/erp-360`, extending existing modules.

| Phase | Scope | Status |
|---|---|---|
| 1. Audit | Inspect repository, database, APIs and UI; recovery branch; database export | Done |
| 2. Foundation | Architecture, permissions, master data, workflow and financial foundations | Existing foundation retained; account mapping conflicts identified |
| 3. Frontend | Layout, navigation, dashboards, forms, productivity features | Navigation, top bar, theme, AI panel and form productivity partly delivered |
| 4. Core modules | CRM, sales, purchase, inventory, engineering, manufacturing, quality, dispatch | Existing workflows retained; missing forms listed in form tracker |
| 5. Rental and services | Availability, billing, scheduling, AMC, conflicts | Existing workflows retained; usage, extension and maintenance forms missing |
| 6. Accounting | Posting rules, statements, reconciliation, assets | Balance sheet, cash movement and bank reconciliation added; assets, depreciation and inventory accounting missing |
| 7. AI and automation | Claude, knowledge, Gmail, WhatsApp, calendar, tasks | Assistant, knowledge search and tasks available; external connections need credentials |
| 8. Mobile and offline | Mobile interface, offline drafts, sync, conflicts | Offline draft queue and recovery added for limited types |
| 9. Migration and validation | Existing data, legacy trials, reconciliation, UAT | Existing data preserved; client migration needs authorised exports |
| 10. Production release | Staging, approval, cutover, rollback | Not started; requires authorization |

## Next implementation items

1. Accountant review of control-account mappings listed on the balance sheet.
2. Inventory valuation account and cost of goods sold, using accountant-approved rules.
3. Fixed asset register and depreciation, using accountant-approved methods.
4. Payroll, after salary rules are approved.
5. Branch master.
6. Missing operational forms listed as ADD in `docs/FORM_IMPLEMENTATION_TRACKER.md`.
7. External integrations after credentials and authorization are provided.
8. End-to-end workflow tests for the scenarios in `docs/TEST_PLAN.md`.

## Decisions needed from the client or accountant

- Correct mapping for ledger accounts whose control key differs from the stored name.
- Depreciation method and useful lives.
- Inventory valuation policy for financial statements.
- Payroll rules and statutory deductions.
- Branch structure.
- Statutory applicability of e-invoice and e-way bill.
- Authorised sample exports from ST/Shanti ERP and Tally.ERP 9.
- Credentials for Claude, Gmail, WhatsApp Business, Google services and the e-invoice provider.
