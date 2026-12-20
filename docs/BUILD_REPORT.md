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

---

## Phase 2 — Sales & CRM (Lead → Receipt, incl. PI)

### What was built

**Rules (pure, unit-tested in `packages/domain/src/sales.ts`)**

- **Credit limit:** exposure = unpaid invoices + open (uninvoiced) orders + this order − unadjusted advances. A limit of 0 means no limit. Settings → Business rules → `credit.mode`:
  - `WARN`: the SO goes to approval by Sales Manager, Accounts Manager or Director.
  - `BLOCK`: submitting is refused.
  - `OFF`: no check.
  - The customer master is shared, so exposure counts both companies.
- **Proforma:** a PI against a fully invoiced SO is refused. Invoiced quantity is traced through SO → TI and SO → packing list → challan → TI.
- **Advances:**
  - A receipt made from a PI or SO, or marked *Advance*, is recorded as an advance against that order.
  - When the order's tax invoice is approved, its advances are set against it automatically, oldest first, up to the invoice total. The TI shows *Less advance adjusted / Balance payable*.
  - An advance that arrives after the invoice is applied at once.
- **Receipts:**
  - A receipt made from a TI settles that TI.
  - A plain receipt settles the customer's open invoices oldest first. The rest stays *on account*, and you can allocate it by hand later.
  - TDS deducted by the customer counts towards settlement.
  - An invoice paid in full gets stage `PAID`.
- **Lost:** leads, enquiries and quotations are marked lost with a reason from a fixed list (Other needs remarks), plus competitor and price. A lost approved document is closed and offers no further conversions.
- **Lead stages:** New → Contacted → Qualified → Enquiry raised (set only by converting) or Lost (set only by *Mark lost*). Converting moves the stages along: lead → ENQUIRY, enquiry → QUOTED, quotation / customer PO / PI → WON.
- **Follow-ups:** each logged follow-up is kept on the document (who, when, outcome, next date). Quotations without a reply fall due after `crm.quoteFollowUpDays`.
- **Lead import:**
  - Reads IndiaMART *Lead Manager* exports (CSV or Excel, their column names) or our template.
  - Skips rows without a phone or e-mail, bad phone numbers, duplicates (phone or e-mail already on a lead, enquiry or customer) and already-imported enquiry IDs.
  - Has a dry-run preview.
  - *Pull from IndiaMART* uses `INDIAMART_CRM_KEY` (server env only).

**Engine**

- New table `DocAllocation` (migration `20261220150000_doc_allocations`) records every ADVANCE / ADJUST / SETTLE.
- Allocations are never deleted. Cancelling a receipt or an invoice stamps `reversedAt` and restores both balances.
- **Conversion lanes:**
  - A proforma, order BOM or job card has its own quantity balance, so making a PI no longer uses up what is left to deliver or invoice.
  - Delivery targets (PL / DC / TI) still share one balance, so nothing can be invoiced twice.
  - The same applies to GE vs GRN, IQC vs PB, rent invoices on a returnable DC, and so on (`SIDE_LANES` in `conversions.ts`).
- **Bug fixed from Phase 1:** document lists hid every document without a stage. The `NOT stage = 'REVISED'` filter is not NULL-safe. The dashboard "open quotes" figure had the same bug.

**API** (`apps/api/src/modules/sales`)

- `GET  sales/customers/:id/credit?orderValue=`: limit, exposure, available, overdue.
- `GET  sales/customers/:id/open-invoices`
- `POST sales/receipts/:id/allocate {allocations:[{invoiceId, amount}]}`
- `GET  sales/docs/:id/allocations`
- `POST sales/:type/:id/lost {reason, remarks?, competitor?, competitorPrice?}`
- `POST crm/:type/:id/follow-up {note, outcome?, nextFollowUp?}`
- `GET  crm/follow-ups?mine=`
- `GET  crm/leads/board?mine=`
- `POST crm/leads/:id/stage`
- `POST crm/leads/:id/customer`: creates the customer master from the lead and links it.
- `GET  crm/leads/template.xlsx`
- `POST crm/leads/import?dryRun=&source=` (multipart)
- `POST crm/leads/pull-indiamart`

**Web**

- CRM & Sales menu: **Follow-ups due**, **Lead board** (drag cards or use the stage menu) and **Import leads (IndiaMART)**.
- On the document screen:
  - a credit warning on draft or submitted SOs;
  - a Follow-ups panel with *Log follow-up*, *Mark lost* and *Create customer* (lead);
  - the lost reason banner;
  - a *Receipts and advances* / *Set against invoices* panel with **Allocate** on receipts.
- The Convert dialog uses the right lane's balance, and asks for a customer when a lead has none.

**Demo data:** `python3 scripts/demo-v2.py` creates a full sales chain through the API: Lead → Enquiry → Quotation → SO → PI → advance receipt → Tax invoice (advance adjusted) → balance receipt.

### How to test

```bash
npm run db:migrate && npm run db:seed && npm run build
python3 scripts/demo-v2.py http://127.0.0.1:4000/api
python3 scripts/smoke-v2.py http://127.0.0.1:4000/api
```

1. **CRM & Sales → Import leads.** Upload an IndiaMART CSV and press *Check file* (duplicates are listed), then *Import*.
2. **Lead board:** move a card to *Contacted*. Open the lead, then *Log follow-up* with next date today; it shows in **Follow-ups due**. Press *Create customer*, *Submit*, then **F9** → enquiry.
3. **Masters → Customers:** give a customer a ₹5,00,000 credit limit. Make an SO for ₹22 lakh: the yellow banner warns, and *Submit* sends it to **My approvals**. With `credit.mode = BLOCK` (Settings → Business rules), submitting is refused.
4. From the approved SO, press **F9** → *Proforma invoice*, approve it, then **F9** → *Record advance receipt* with ₹5,00,000.
5. From the SO, press **F9** → *Tax invoice*, then *Submit*. Totals show *Less advance adjusted ₹5,00,000* and the balance payable.
6. From the TI, press **F9** → *Record receipt* for part of the balance. The TI balance drops. A plain receipt (Receipts → New) pays the oldest invoices. Cancel it and the invoice balance comes back.
7. Mark a quotation lost with reason *Price* and a competitor.

Automated checks:
- Domain: 59 unit tests, 15 new: credit check, advance adjustment, receipt allocation, proforma block, lanes, lead stages, follow-up dates, lost reasons, lead import cleaning.
- `smoke-v2.py`: 38 named checks plus status-code expectations, 26 named checks new for Phase 2.

### Known gaps

- Credit notes do not reduce invoice balances yet; that comes in Phase 4 with billing.
- Ledger postings for receipts arrive with Finance (Phase 7). Today receipts and allocations update document balances only.
- The IndiaMART pull uses their published v2 CRM listing API. It could not be tried from this sandbox (no outbound access), so test it with your key.
- Auto-settling a plain receipt oldest first is the default. Use Allocate to re-point money that was left on account. Settled allocations cannot yet be moved without cancelling the receipt.
