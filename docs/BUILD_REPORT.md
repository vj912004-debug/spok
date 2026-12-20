# Build report

One section per phase: what was built, how to test it, known gaps. Plan and decisions: `PHASE0_AUDIT.md`.

---

## Phase 1 — Foundation

### What was built

**Companies, years, numbering**
- Two companies (Pvt Ltd `SP`, firm `SPF`), each with its own GSTIN, financial years and number series.
- Numbers look like `SP/QTN/26-27/0001`. Revisions add `-R1`, `-R2`.
- A series is created the first time a document type is saved in a year, and its counter can only move forward.
- The company switcher in the top bar sends `x-company-id` with every call. Users only see the companies they are linked to.

**Document engine (`Doc` + `DocLine`)**
- Covers all 46 document types, each driven by a form definition in `packages/domain`.
- Status flow: Draft → Submitted → Approved → Closed, or Cancelled (a reason is required).
- Approval rules (value, discount) send a document to the right roles, with no self-approval.
- "Convert to…" respects line balances, links parent and child, and keeps parent conversion state (none / partial / full).
- A document with live children cannot be cancelled.
- Approved documents post stock (weighted average, no negative stock unless allowed). Cancelling reverses it.
- GST: CGST + SGST or IGST from the place of supply (the site state, else the customer state), with round-off to the rupee.
- One letterhead PDF works for every type: company GSTIN and PAN, item grid, tax, ₹ totals, amount in words (lakh/crore), terms, IRN block, and a DRAFT or CANCELLED watermark.
- Excel export for every list, plus bulk approve.

**Masters**
- Customers:
  - GSTIN check-digit validation; state and PAN filled from the GSTIN.
  - Duplicate warning (same GSTIN is blocked; similar name or phone warns).
  - Sites and contacts.
  - Account panel: outstanding, credit limit, machines.
- Vendors and items (type, UOM, HSN, GST, costing, reorder levels).
- Stores and yards, by kind: main, raw, WIP, FG, rental yard, rejection, job-work, van, scrap.
- Machines:
  - The serial number is unique.
  - Ownership: sold, rental fleet, stock or customer-owned.
  - Warranty dates and rent rates.
- Masters are deactivated or retired, never deleted. Every change is audited with before and after values.
- Excel import with a template and a dry run that checks every row before anything is saved.

**Machine record** (`/machines/:id`)
- Coverage: warranty and AMC.
- Location: customer and site, or store.
- Lifetime revenue, cost and margin.
- Timeline of events, and every document that names the serial.
- `/machines/find?serial=` is the link for the name-plate QR.

**Settings**
- Companies (address, bank, letterhead footer, e-invoice flag) and financial years (add, make current, close or reopen).
- Number series editor.
- Business rules: negative stock, credit mode, 3-way match tolerances, follow-up days, oil test limits, service place of supply.
- Terms templates.
- Which company each user may use.

**Web (ST-ERP style)**
- Collapsible left menu by module.
- Ctrl+K palette for screens ("new quotation") and records (customers, items, serials, document numbers).
- List screens: status tabs, search, DD-MM-YYYY date filters, keyboard ↑↓ Enter.
- Record screens: header plus item grid, live GST totals, chain strip, approvals, files, Convert-to dialog, revise, copy and print.
- F2 save, F3 new, F9 convert, Esc back. A warning shows when you leave with unsaved changes.

**Hardening**
- The 2FA "000000" bypass now works only outside production.
- The API refuses to start in production without a strong `JWT_SECRET`.
- Business-rule errors return HTTP 400 with plain messages and field errors.
- The document-chain endpoint now checks company and permission.

### How to test

```bash
npm install && npm run build
npm run db:migrate && npm run db:seed
npm run dev            # API :4000, web :3000
python3 scripts/smoke-v2.py http://127.0.0.1:4000/api
npm test
```

1. Sign in as `admin@sumeshpetroleum.com` / `Admin@123`. The dashboard shows company SP, FY 26-27.
2. Press **Ctrl+K**, type `new quotation`, press Enter.
3. Pick *Gujarat Power Transmission*, format *New machine*, and site *Kosamba*. Add an item. The totals show CGST + SGST.
4. Press **F2**. You get number `SP/QTN/26-27/0001`.
5. Press **Submit**. With no rule hit, it is approved straight away. Give a 12% discount to see it wait in **My approvals** instead.
6. Press **F9**, choose *Convert to sales order*, and fill in the delivery date. The SO opens with the chain strip `QTN → SO`.
7. **Print** opens the letterhead PDF.
8. Switch the company to **SPF** in the top bar. Lists are empty, and numbering starts at `SPF/…`.
9. Go to Masters → Customers → New and type GSTIN `24AABCG1234A1Z5`. It is rejected (bad check digit). The valid `24AABCG1234A1ZJ` fills the state and PAN.
10. Go to Machines → `SP-OFM-6K-2511` to see the machine record: warranty active, installed at Kosamba.

Automated checks:
- Domain: 44 unit tests (GST, FY, GSTIN, numbering, status, conversions, stock, master validation).
- API: 7 existing unit tests.
- `scripts/smoke-v2.py`: 18 end-to-end checks against a running API.

### Known gaps

- **The firm's legal name is a placeholder** ("Sumesh Petroleum (proprietary firm)"). Its address copies the Pvt Ltd's. Correct both in Settings → Companies.
- Legacy tables keep a nullable `companyId`. Nothing new writes to them, and Phase 10 imports their rows into the engine.
- Two-factor sign-in is still the old demo scheme. Real TOTP enrolment is planned for Phase 10.
- Business rules (Settings → Business rules) are shared by both companies, not set per company.
- Excel import covers masters. Opening stock and opening balances come in Phase 10.
- The dashboard is basic. Phase 8 adds the real one.
