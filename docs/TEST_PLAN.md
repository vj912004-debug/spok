# Test plan

## Commands

```bash
npm test
npm exec -w api -- tsc --noEmit
npm exec -w web -- tsc --noEmit
python3 scripts/smoke-v2.py http://127.0.0.1:4000/api
node scripts/ui-smoke.cjs http://127.0.0.1:3000
```

## Results on 22 December 2026

| Check | Result |
|---|---|
| Domain unit tests | 137 passed |
| API unit tests | 12 passed |
| API TypeScript check | Passed |
| Web TypeScript check | Passed |

`smoke-v2.py` was run against the local API. Its first 38 checks passed, covering phases 1 and 2. It then stopped in phase 3 because the demo component items `RM-HTR6`, `RM-FH10`, `RM-SSP25`, `RM-VP300`, `RM-MSF6K` and `RM-PNL6K` are absent from this database. They were also absent from the backup taken before the transformation. The full seed was not rerun because it deletes customer contacts for the GPTL customer.

Before that rerun, the stores `WH-RAW`, `WH-WIP`, `WH-FG`, `WH-YARD`, `WH-REJ`, `WH-JW` and `WH-SCRAP`, defined in the seed, were added because they were missing. The rejection store is required by rejected-material handling in GRN and incoming QC.

Inventory verification through the API:
- Stock adjustment increase of 5 required approval and raised stock from 0 to 5.
- Stock count of 4 recorded book quantity 5 and difference −1.
- Adjustment created from the count decreased stock to 4 after approval.
- Transfer moved 1 from the raw material store to finished goods.
- Scrap moved 1 from finished goods to the scrap store.
- Transfer between the same store and transfer above available stock were refused.
- Cancelling the verification documents reversed their stock movements.

Customer PO comparison: a PO created from quotation SP/QTN/26-27/0007 with changed quantity and rate was sent for approval, and the differences appeared on the document.

Rental usage calculated 6 operating hours from meter readings 10 to 16 and refused a closing reading below the opening reading. Approved blocked maintenance changed equipment SP-6K-955637 to under maintenance, and cancellation restored Available.

`ui-smoke.cjs` could not run because the Playwright package is not installed. Browser checks were performed with the interactive browser instead.

## Checks performed through the API and browser

| Area | Check | Result |
|---|---|---|
| Customer autofill | Select Gujarat Power Transmission Ltd. on a quotation | Code, GSTIN, contact and payment terms displayed; payment terms filled with NET 30 |
| Standard charges | Add Dealer Price List FY26 lines to a service quotation | Two lines added and totals calculated |
| Draft recovery | Reload a new quotation with unsaved lines | Restore prompt restored the lines |
| Offline sync | Upload incomplete service ticket | Stored as saved server draft with status needing input |
| Offline recovery | Open saved offline ticket with Complete and restore | Complaint, source and type restored |
| Bank reconciliation | Match, duplicate match, amount mismatch, unmatch, sales user match | Valid match succeeded; duplicate and mismatch refused; unmatch succeeded; sales user refused with 403 |
| Balance sheet | Open report | Assets ₹22,14,860.00 equal liabilities and equity; account mapping warnings shown |
| Cash movement | Open report | Receipt inflow ₹24,00,000.00, outflow ₹8,00,000.00, closing ₹16,00,000.00 |
| Portal isolation | Customer portal account calls internal endpoints and another customer's PDF | Refused with 403 |
| History | Earlier quotations | Records listed read-only |
| Knowledge | Company knowledge | Three help articles listed with sources |
| Catalogue | Module catalogue records | Earlier records listed |
| Integrations | Integration status | All listed integrations shown as not connected |
| Interface | Navigation, dark mode, AI panel | Requested menu groups present; dark mode applied; AI panel opened |

## Requested workflow tests

| # | Workflow | Status |
|---|---|---|
| 1 | Inquiry to quotation, PI, order, invoice and payment | Covered by earlier smoke checks in `docs/BUILD_REPORT.md` |
| 2 | Manufacturing order from BOM to costing and dispatch | Covered by earlier smoke checks |
| 3 | Purchase order with partial GRN and rejection | Covered by earlier smoke checks |
| 4 | Material reservation and movement | Partly covered by stock checks |
| 5 | Rental reservation and double-booking prevention | Covered by earlier smoke checks |
| 6 | Rental extension, recurring billing and return | Billing and return covered; extension missing |
| 7 | Service report, sign-off and billing | Covered by earlier smoke checks |
| 8 | Combined manufacturing, rental and service project | Not tested as one project |
| 9 | Partial invoices and payments | Allocation covered by earlier smoke checks |
| 10 | Credit notes and reversals | Covered by earlier smoke checks |
| 11 | Accounting trial balance | Covered; balance sheet added |
| 12 | Gmail integration | Not available |
| 13 | WhatsApp task assignment | Not available |
| 14 | AI permissions | Covered by assistant unit tests |
| 15 | Offline synchronisation | Incomplete entry preservation and recovery checked |
| 16 | Data migration and reconciliation | Import checks exist; client reconciliation pending |
| 17 | Backup restoration | Export created; restoration not tested |
| 18 | Customer and vendor security | Customer isolation checked; vendor account not available |

## Known interface issue

The Next.js development overlay reports a hydration warning pointing to the application shell. The page contains attributes added by browser automation, and the cause is not confirmed.
