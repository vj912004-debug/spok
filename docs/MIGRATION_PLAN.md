# Migration plan

Two migrations are separate.

## Migration A: existing application

### Recovery

- Branch `transformation/erp-360` starts from `214b8ad`.
- `main` at `ae2e175` is unchanged.
- Database export before transformation: `backups/db-2026-12-22-before-transformation`, JSON per table, 129 tables, 3,060 rows.

### Schema

- Original migration history is retained in the active migrations folder, and the consolidated baseline is preserved in `packages/database/prisma/migrations_legacy`.
- Additive migration `20261222120000_portals_reconciliation_sync` adds the vendor portal link, bank statement lines and synchronisation operations.
- `prisma migrate status` reports the schema is up to date.
- No tables were dropped and no records were deleted.

### Earlier records

- Earlier quotations, sales orders, proforma invoices, invoices, purchase orders, leads, service requests and rental agreements are shown read-only under Reports and module menus at `/history/...`.
- Earlier module catalogue records are shown at `/catalog`.
- Data import can copy earlier leads, quotations, sales orders, invoices and purchase orders into a read-only archive in the document engine.

### Ledger accounts

Earlier ledger accounts share codes with control accounts, and control keys were attached to them. Existing postings remain unchanged. The balance sheet lists the conflicts. Reclassification requires accountant approval and authorised adjustment entries.

## Migration B: client legacy systems

The client uses ST/Shanti ERP and Tally.ERP 9. These are separate from this application.

Available path: Settings → Data import, using authorised export files.

| Import | Result |
|---|---|
| Opening stock | Stock quantities and value by store |
| Outstanding receivables and payables | Opening bills that appear in ageing and statements and post against capital |
| Open documents | Draft sales orders, purchase orders, rental agreements, AMCs, quotations, enquiries and leads |

Each import has a template, dry run, all-or-nothing validation and duplicate protection.

### Steps before cutover

1. Verify exact versions of the client systems and supported export formats.
2. Obtain authorised sample exports.
3. Map fields to import templates.
4. Remove duplicate master records after review.
5. Import into a staging database.
6. Reconcile account balances, invoice-wise outstanding amounts, inventory quantities and valuation, active rentals, service orders and fixed assets.
7. Run parallel operation until client and accountant acceptance.
8. Cut over only with authorization, keeping legacy systems available for rollback.

### Limits

- Opening stock does not post to an inventory account.
- Running rentals and AMCs need dispatch and visit history from cutover onward.
- Earlier AMC contracts and service records are not archived by the import.
- No live connection to Tally or ST/Shanti ERP is configured.
