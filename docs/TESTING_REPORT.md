# Testing Report

**Updated:** 2026-12-12  
**Phase:** Phase 2 hardening batch  

---

## Current automated coverage

| Suite | Location | Status |
|-------|----------|--------|
| Auth / GST / field mask / FY helpers | `apps/api` vitest | **7 passed** (2026-12-12) |
| API TypeScript build | `tsc -p tsconfig.build.json` | **Pass** after Phase 2 |
| API e2e | `apps/api/test/app.e2e-spec.ts` | Minimal stub |
| Web unit / e2e | — | Not started |
| Smoke script | `scripts/smoke-erp.py` | Manual helper |

**Run API tests:**

```bash
cd apps/api && npm test && npx tsc --noEmit -p tsconfig.build.json
```

---

## Critical integration tests (spec §41) — tracking

| # | Scenario | Status |
|---|----------|--------|
| 1 | Lead → quotation | Manual / partial |
| 2 | Quotation → sales order | Manual / partial |
| 3 | BOM calculation | Manual / partial |
| 4 | Material shortage calculation | Not automated |
| 5 | PR creation from shortage | Not automated |
| 6 | Partial GRN | Not automated |
| 7 | Quality rejection / quarantine | Not automated |
| 8 | Material issue vs WO | Not automated |
| 9 | Production completion | Not automated |
| 10 | Finished goods receipt | Not automated |
| 11 | Unique machine registration | Partial (QC path) |
| 12 | Partial dispatch | Not automated |
| 13 | Concurrent rental booking conflict | Manual (service enforces) |
| 14 | Rental extension conflict | Not automated |
| 15 | Partial equipment return | Not automated |
| 16 | Duplicate rental billing prevention | Not automated |
| 17 | Deposit settlement | Manual / partial |
| 18 | Service spare consumption | Not automated |
| 19 | AMC scheduled visits | Partial |
| 20 | Warranty-covered service | Partial |
| 21 | Partial invoice payment | Manual / partial |
| 22 | Balanced accounting entries | Not automated |
| 23 | Accounting reversal | Not automated |
| 24 | Unauthorized data access prevention | Partial (guards) |
| 25 | AI permission enforcement | Partial |
| 26 | AI document extraction review | Manual |
| 27 | AI-disabled operation | Manual / design |
| 28 | Offline sync conflict | Not started |
| 29 | Duplicate webhook prevention | Not started |
| 30 | Backup restoration | Ops procedure TBD |

---

## Phase gate rule

Do **not** mark a module `Verified` in `MODULE_CHECKLIST.md` until its critical workflows have automated or documented UAT evidence in this file.

---

## Next testing batch (recommended)

1. Expand vitest for: GST totals, rental overlap, stock non-negative, `allocateDocumentNo` concurrency, approval self-block, credit limit.  
2. Add API e2e happy paths for W1/W2/W3 smoke.  
3. Playwright smoke for login + create lead + create quote (optional Phase 10).  
