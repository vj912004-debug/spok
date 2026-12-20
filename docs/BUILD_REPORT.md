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

---

## Phase 3 — Engineering, MRP, Purchase, Stores, Bill passing

### What was built

**Rules (pure, unit-tested in `packages/domain/src/purchase.ts`)**

- **BOM explosion:** qty × machines × (1 + wastage %). A component's own wastage overrides the BOM's. The same item listed twice is merged.
- **MRP:** net requirement = required − free stock (on hand − reserved, excluding rejection / scrap / job-work stores) − open PO qty − open indent qty.
- **Reorder:** items at or below their reorder level (counting what is on order) get a suggested qty: the largest of the reorder qty, the qty up to max stock, or the shortfall.
- **Vendor choice:** quotes are ranked by landed rate (rate + freight). Within 1% of the best price, the shorter lead time wins, then the better rating.
- **GRN:** accepted + rejected must equal the qty received. If *accepted* is left blank, everything not rejected counts as accepted.
- **3-way match (PO ↔ GRN ↔ bill):**
  - A bill line fails if the qty billed so far is more than the qty accepted at GRN (+ qty tolerance %), or its rate is above the PO rate (+ rate tolerance %).
  - Excesses that together stay under the amount tolerance (₹) are accepted.
  - Lines not linked to a PO and GRN never pass.
  - Tolerances are in Settings → Business rules (`match.*`).
- **ITC-04:** goods with a job worker for over 1 year (3 years for capital goods) count as deemed supply. The report gives quarter (Q1–Q4) and half-year (H1/H2) periods.
- **Duplicate vendor bill:** a vendor's bill numbers are compared ignoring case, spaces, `/`, `-`, `_` and `.`.

**Engine hooks** (`apps/api/src/modules/purchase`)

| Doc | Rule |
|---|---|
| SO → **Order BOM** | Components come from the approved BOM master of each SO item, × qty. With no BOM, engineering enters them. |
| Order BOM → **Indent** | Only the MRP shortages are indented (kind MRP). If nothing is short, the indent is refused. |
| Indent / RFQ → **PO** | The vendor must be chosen. From an RFQ, rates come from that vendor's quote and only the lines they quoted are taken. Otherwise a blank rate takes the last PO rate to that vendor. A PO cannot be submitted with a zero rate. |
| **GRN** | Accepted / rejected split is checked. Accepted qty goes into the receiving store at the PO rate. Rejected qty goes into the *Rejection* store. A gate entry is a side lane, so it does not use up the PO qty. |
| **Incoming QC** | Rejections need a reason, and rejected qty moves from the receiving store to the rejection store. |
| **Purchase bill** | Duplicate vendor bill nos. are refused. On submit, the 3-way match runs; a mismatch sends the bill to Accounts Manager / Director with the reasons. The match result is saved on the bill. |
| **Debit note** (from a bill) | Reduces the bill balance. |
| **Payment** | Made from a bill, it settles that bill. A plain payment settles the vendor's bills oldest first. The rest stays on account and can be allocated later. Cancelling reverses it. |
| **Job-work challan** | OUT takes stock out of the store. A new conversion, JWC OUT → *Receive back* (IN), brings it back and keeps the link that ITC-04 uses. An IN challan must come from an OUT challan. |

**Engine:** converting from an untaxed document (indent, RFQ, BOM, challan) to a taxed one now takes the GST rate from the item master. Before this fix, those lines came through at 0%.

**API**
- `GET  engineering/boms/:productId/explode?qty=`
- `GET  mrp/order-boms/:id/shortages`
- `GET  mrp/reorder`
- `POST mrp/reorder/indent`
- `GET  purchase/items/:itemId/vendors`: past vendors, best first, with last rate, average rate and average lead time.
- `PUT  purchase/rfqs/:id/quotes`
- `GET  purchase/rfqs/:id/comparison`
- `GET  bills/purchase-bills/:id/match`
- `GET  bills/vendors/:id/open-bills`
- `POST bills/payments/:id/allocate`
- `GET  stores/stock?warehouseId=&q=&below=`
- `GET  stores/stock/ledger?itemId=&warehouseId=`
- `GET  stores/job-work/itc04?fy=2026-27&period=Q3`

**Web**
- **Stores → Stock balance & reorder:** balance by item × store with free qty, average rate and value. A ledger opens per line. The *Reorder* tab has editable qtys and **Raise indent**.
- **Stores → ITC-04 (job work).**
- Document panels:
  - Order BOM: MRP table, *Load from BOM master* (draft) and *Raise indent for shortages*.
  - RFQ: *Enter quotes* (vendors × lines), comparison with the recommended vendor and **Create PO** per vendor.
  - Purchase bill: 3-way match result.
  - Indent and draft PO: *Past vendors (best first)* per item.
  - Payment and bill: allocations, with **Allocate** on payments.
- The Convert dialog asks for the vendor when going from an indent or RFQ to a PO.

**Seed:**
- Six bought-out components with HSN, purchase cost, reorder levels and lead times.
- BOM `BOM-6K-V2` for the 6000 LPH machine with item-linked components. The old free-text `BOM-0001` is marked superseded.
- Opening stock in the raw-material store.

`scripts/demo-v2.py` adds a purchase chain: order BOM → indent → PO → GRN → bill → payment.

### How to test

```bash
npm run db:seed && npm run build
python3 scripts/smoke-v2.py && python3 scripts/demo-v2.py
```

1. Open an approved SO for the 6000 LPH machine and press **F9** → *Create order BOM*. Six components load from the BOM master. Submit it. The MRP panel shows heaters 4 short (12 needed, 8 in stock), plus the vacuum pump, frame and panel.
2. Press **Raise indent for shortages** and submit. Back on the BOM, everything is now covered (the open indent counts).
3. From the indent, press **F9** → *Send RFQ* and submit. **Enter quotes** for two vendors. The cheaper one gets the trophy. Press **Create PO**.
4. From the PO, make a *Gate entry*, then **F9** → *GRN*. On the heater line, enter accepted 3 and rejected 1, then submit. Stores → Stock shows 3 more heaters in the raw store and 1 in the rejection store. Open **Ledger**.
5. From the GRN, press **F9** → *Purchase bill*. Raise the heater rate by 10% and submit. The 3-way match panel lists *billed 4, only 3 accepted* and *10% above PO rate*, and the bill waits in **My approvals**. Try booking the same vendor bill no. again: it is refused.
6. From the bill, make a *Debit note* (the balance drops), then a *Payment* (the bill becomes PAID).
7. Create a Job-work challan (OUT, 10 m pipe), then **F9** → *Receive back* 6 m. **ITC-04** shows 4 m pending.

Automated checks:
- Domain: 72 tests, 13 new: 3-way match ×6, BOM, MRP, reorder, vendor ranking, GRN split, ITC-04, bill nos.
- `smoke-v2.py`: 23 new Phase 3 checks. The test resets the demo components to a known stock first, so re-runs give the same results.

### Known gaps

- Items flagged *QC required* go straight into the receiving store at GRN. There is no quarantine store until IQC. Use IQC rejections to move failed material out.
- Rate and qty variance on a bill are flagged and sent for approval. The debit note for the difference is still raised by hand (F9 → Debit note).
- Payments do not post to the ledger yet (Phase 7). TDS on bills is recorded but not computed.
- ITC-04 is a working report on screen. The JSON for the GST portal comes with Statutory (Phase 7).
- The vendor rating used in quote ranking has no entry screen yet. Ranking works on price and lead time.

## Phase 4 — Production, QC, Dispatch, Sales billing

### What was built

**Rules in `packages/domain/src/billing.ts`** (pure, unit-tested):
- Job card stages: Planned → Fabrication → Assembly → Wiring → Testing → Painting → Completed. A stage moves one step forward, or back for rework. Completed is final.
- FAT pass / fail. Outlet BDV must be ≥ `oil.bdvMinKv` and moisture ≤ `oil.ppmMax`. Vacuum must be ≤ `fat.vacuumMaxMbar`, flow ≥ `fat.flowMinPct`% of the machine's rated LPH, and heaters & controls OK. Every failed check is named with its limit.
- Warranty runs from the commissioning date for N months; the last day is inclusive (15-04-2026 + 12 → 14-04-2027).
- Dispatch serial check: a finished-machine line needs a serial and quantity 1, and no serial appears twice.
- Credit notes:
  - Never more than what is left on the invoice after earlier credit notes.
  - Section 34 limit: 30 November after the invoice's financial year.
  - A credit note reduces the invoice balance. Any excess stays on the note as customer credit.
  - A debit note is a separate receivable.
- E-invoice:
  - An IRN is needed only for B2B documents (the buyer has a GSTIN) of an e-invoice company.
  - Final print waits for the IRN. An IRN can be cancelled within 24 hours.
  - The IRP payload (NIC schema 1.1) is built with a pre-flight list of what the IRP would reject: GSTINs, 6-digit pincodes, 4–8 digit HSN, totals.
- E-way bill: needed above ₹50,000 of goods (`ewb.threshold`); services (SAC 99…) never need one. Validity is 1 day per 200 km.
- Credit and debit notes copy the invoice lines but do not use up their quantity, so several price-difference notes are possible.

**Engine hooks (`apps/api/src/modules/billing/`):**
- **Job card** (SO → JC):
  - One job card per machine, never more than the order quantity.
  - With no serial chosen, a new machine is registered (serial `SP-yymm-nnnn`) and reserved for the customer.
  - Released on approval. **Production progress** moves it through the stages.
  - *Complete* adds up the material issued against the machine (MIS less MRN, at stock value). It receives the machine into the finished-goods store at that cost and records BUILT with the cost on the timeline.
  - Cancelling releases the serial.
- **FAT** (JC → FAT): only after the job card is completed. Pass / fail is worked out on submit and stored, with a FAT event on the timeline. A failed FAT can become a **rework note**, followed by a fresh FAT.
- **Test certificate**: only from a passed FAT. It sets the warranty months.
- **Packing list** from the test certificate: one line for the machine (serial, the SO line's rate and HSN), linked to the order line so delivery against the order is tracked.
- **Delivery challan**:
  - Defaults to the finished-goods store. The serial check runs on submit.
  - A machine must have a passed FAT, cannot already be dispatched or installed, and cannot be on two challans.
  - Approval takes the machine out of stock and sets it DISPATCHED, with the customer and site and a timeline entry.
  - Cancelling puts it back.
- **Tax invoice**: a machine line records SOLD with the revenue on the timeline.
  - An invoice with a live IRN cannot be cancelled: cancel the IRN within 24 hours, or issue a credit note.
  - An invoice with live notes cannot be cancelled either.
- **Credit note** (TI → CN): checked on submit. Approval allocates it against the invoice balance (allocation kind CREDIT_NOTE); cancelling reverses it.
- **Debit note** (TI → DN): counts as a receivable. It appears in open invoices, receipts settle it, and it counts toward credit exposure. Unadjusted credit notes reduce credit exposure.
- **Installation & commissioning** (TI → ICR): the machine becomes SOLD_INSTALLED with installed date, warranty start / end and site, plus an INSTALLED event.
- **E-invoice gateway** (`einvoice.gateway.ts`), credentials from env only:
  - `EINVOICE_MODE=sandbox` (default) computes the IRN exactly as the IRP does (SHA-256 of GSTIN + FY + type + number). It returns ack no., a JWT-shaped signed QR and EWB numbers, all marked SANDBOX.
  - `gsp` posts to `EINVOICE_GSP_URL` with the credentials in the `EINVOICE_*` variables.
  - Every IRN / cancel / EWB is audited.
- **Endpoints:**
  - `GET|POST production/job-cards/:id/progress|stage`
  - `GET billing/:type/:id/einvoice`
  - `POST billing/:type/:id/irn`, `…/irn/cancel`
  - `POST billing/invoices/:id/ewb`
  - `GET billing/invoices/:id/notes`
- **PDF**: a B2B invoice of an e-invoice company without an IRN carries an **IRN PENDING** watermark and the red "not valid as a final tax invoice" line. Once the IRN exists, the IRN, ack and QR print.

**Web panels on the document screen** (`billing-extras.tsx`):
- *Production progress* on a job card: stage stepper, Move / Complete / Send back, machine, material cost against budget, FATs and issues.
- *FAT result* table with each reading against its limit.
- *E-invoice & e-way bill* on TI / CN / DN: SANDBOX badge, pre-flight list, Generate IRN, Cancel IRN (reason + remark), E-way bill (vehicle, km, transporter).
- *Credit / debit notes against this invoice* with the net receivable.
- Invoice totals now read "Less received / adjusted"; receipts show "Allocated / Not yet allocated".

### How to test

```bash
npm run db:seed && npm run build
python3 scripts/smoke-v2.py && python3 scripts/demo-v2.py
```

1. Open an approved SO for a machine and press **F9** → *Job card*. The machine serial is allotted. Submit (release) it.
2. On **Production progress**, move through the stages. Issue material from Stores → Material issue with the machine serial. Press **Complete job card**: the material cost shows, and Stores → Stock has the machine in Finished Goods.
3. **F9** → *FAT report* with BDV 55 kV and submit. The FAT result shows *Fail* for BDV. **F9** on it offers *Rework note*; a test certificate is refused. Make a new FAT from the job card with BDV 72 and flow 5,800: it passes.
4. Test certificate → packing list → delivery challan. The machine record shows DISPATCHED, and the timeline shows BUILT, FAT, DISPATCHED.
5. **F9** → *Tax invoice*, then submit. The print says IRN PENDING. In **E-invoice & e-way bill**, press **Generate IRN**, then **E-way bill** (vehicle GJ06AB1234, 120 km). Try *Cancel doc*: it is refused while the IRN is live.
6. **F9** → *Raise credit note*, set the rate to 10,000 and submit. The invoice balance drops by ₹11,800 and the notes panel shows it. A credit note for the full invoice is now refused.
7. **F9** → *Installation report*. The machine becomes *sold installed*, with the warranty from the commissioning date.

Automated checks:
- Domain: 86 tests, 14 new: stages, FAT ×3, warranty, serial check, CN deadline / limit / effect, IRN rules ×2, EWB, IRP payload, notes not using up quantity.
- `smoke-v2.py`: 30 new Phase 4 checks.
- `demo-v2.py`: new production lane.

### Known gaps

- **GSP mode is not tested against a live GSP**: there is no network access or credentials here. Each GSP has its own authentication (token call, encryption keys). `EinvoiceGateway.gspCall` must be adapted to the chosen GSP before going live. Sandbox mode is fully working.
- E-way bill cancel / extend and Part-B vehicle update are not built. Cancelling the IRN clears the EWB locally only.
- A credit note for returned goods does not bring stock back: record the return with a material return note.
- The finished-goods receipt does not include labour or overhead. Costing (Phase 7) adds them.
- IRN on credit / debit notes uses the same panel, but the sandbox does not check them against the original invoice's IRN.
- The seeded machine item had no HSN; the seed now sets 84212300. Real items need correct HSN codes, or the IRN pre-flight blocks them.

## Phase 5 — Rental

### What was built

**Rules in `packages/domain/src/rental.ts`** (pure, unit-tested):
- **Rent periods, billed in arrears:**
  - A period is invoiced once it has ended.
  - The cycle is the calendar month (part month first) or monthly from the start date, as the agreement says.
  - Billing continues from the last invoiced date and stops at the return date; nothing is billed after return.
  - Missed months are caught up, one invoice per period.
- **Rent charge:**
  - Monthly rent is pro-rated by days of the cycle: 20 days of October at ₹1,85,000 → ₹1,19,354.84.
  - Weekly rent is charged by days / 7; daily rent by days.
  - The minimum hire period is topped up on the machine's last bill at the daily equivalent (monthly ÷ 30).
- **Availability:**
  - A machine goes out only if it is in the rental fleet and in the rental yard.
  - It must be available, reserved for this agreement, or returned, and not booked on another agreement for overlapping dates.
  - An agreement on rent counts as booked until its machines are returned.
- **Security deposit is a liability, not income:** held = received − refunded − adjusted. A refund or adjustment can never exceed what is held.

**Engine hooks (`apps/api/src/modules/rental/`):**
- **Rental agreement:**
  - Each line needs a machine and a rate. The machine must be in the rental fleet, not sold or retired, and not booked over overlapping dates.
  - Approval reserves the machine (timeline entry); cancelling releases it.
- **Security deposit** (RA → SD): defaults to the agreed deposit, and once one is held, to refunding it. The refund / adjust limit is checked on submit.
- **Returnable dispatch** (RA → RDC):
  - Defaults to the rental yard with the agreement's machines.
  - The yard / free / double-booking check runs on submit.
  - Approval: machine RENTED at the customer site, RENTED_OUT on the timeline, agreement stage ON_RENT.
- **Return challan** (RDC → RRC):
  - The return date cannot be before dispatch or in the future.
  - Approval: machine RETURNED into the yard with the hour meter.
  - The dispatch and agreement become RETURNED when every machine is back.
  - The **last rent invoice (up to the return date) is raised at once**.
- **Return inspection** (RRC → RIN):
  - Prefilled 6-point checklist; damaged or missing items need a cost.
  - Approval: the machine becomes DAMAGED (MAINTENANCE on the timeline), or AVAILABLE again.
  - **Damage invoice** (RIN → TI): kind DAMAGE, the costed items, 18% GST.
- **Rent invoice** (RDC → TI, kind RENT):
  - Lines: each machine for its days out, SAC 997319, the agreement's rate and GST; operator charges pro-rated; minimum-hire top-up on the last bill.
  - The invoice carries the period, dispatch and agreement.
  - "Billed up to" comes from the live rent invoices, so cancelling one makes that period due again and nothing can be billed twice.
  - Converting by hand gives the next due period only. A running month is refused.
- **Monthly auto-billing:**
  - A job in the API checks every 30 minutes and runs once a day after 06:00 IST, for each company.
  - Every due period of every dispatch becomes an invoice, made as the system administrator.
  - Invoices are **drafts for accounts to check** by default; setting `rent.autoSubmit` = true submits them.
  - Accounts / directors get a notification, and every run is audited.
  - `RENT_BILLING_JOB=off` turns the job off, e.g. on a second API instance; runs are idempotent anyway.
  - **Rent billing** (Rental menu) shows what is due on every dispatch, with **Raise due invoices**.
- **Fleet availability** (Rental menu): every rental machine with status, location, bookings, and free / reason for the dates chosen.
- **Endpoints:**
  - `GET rental/availability`
  - `GET rental/billing/due`
  - `POST rental/billing/run`
  - `GET rental/agreements/:id/summary`
- **Agreement screen:** *Rental status* panel with dispatches (on rent / returned, billed up to, periods due), rent and damage invoices, and the deposit held against the agreed amount.
- **Seed:** rent item `RENT-OFM` (SAC 997319, 18%). Rental fleet machines without a location are placed in the rental yard.
- **Fix:** a damage invoice line with a machine no longer records the machine as SOLD (only machine / used-machine invoices do).

### How to test

```bash
npm run db:seed && npm run build
python3 scripts/smoke-v2.py && python3 scripts/demo-v2.py
```

1. Rental → **Fleet availability**: pick dates and see which machines are free.
2. New **Rental agreement**: start 12-10-2026, a machine from the yard, rent ₹1,85,000 / month, basis *Per month*, deposit ₹2,00,000. Submit. A second agreement for the same machine and dates is refused.
3. **F9** → *Record security deposit* and submit. **F9** → *Dispatch machine*, dispatch date 12-10-2026, then submit. Try dispatching a machine that is not in the yard: it is refused.
4. Rental → **Rent billing** shows two periods due (12–31 Oct ₹1,19,354.84, November ₹1,85,000). Press **Raise due invoices**: two draft rent invoices. Press again: nothing more.
5. From the dispatch, **F9** → *Return challan* today, then submit. The final invoice (1 Dec to today) is created at once, and the agreement shows *billed up to* today.
6. **F9** → *Return inspection*: mark one item damaged at ₹15,000 and submit. The machine becomes *damaged*. **F9** → *Create damage invoice* gives ₹17,700.
7. **F9** on the agreement → *Record security deposit* defaults to refunding the ₹2,00,000 held.

Automated checks:
- Domain: 97 tests, 11 new: periods ×5, charge ×3, availability ×2, deposit.
- `smoke-v2.py`: 21 new Phase 5 checks.
- `demo-v2.py`: rental lane with the machine left on rent, so the billing screen has a live row.

### Known gaps

- The deposit is tracked as a liability per agreement. Posting to a ledger account comes with Finance (Phase 7). *Adjusted against invoice* reduces what is held but does not settle the invoice automatically: allocate it through a receipt.
- Partial returns are billed per machine, by days out. A machine swap mid-rental needs a return plus a new dispatch on the same agreement.
- The daily job runs inside the API process (no external scheduler). With several API instances, set `RENT_BILLING_JOB=off` on all but one (double runs are harmless but wasteful).
- Rental quotation → agreement does not carry the machine; it is chosen on the agreement.
- Rent invoices for machines out on rent across a financial year end are numbered in the year of the invoice date (today), not the period.

## Phase 6 — Service

### What was built

**Rules in `packages/domain/src/service.ts`** (pure, unit-tested):
- **Cover on a date:** warranty first (until the machine's warranty end), then any live AMC covering the date, else none. The label says which, and until when.
- **Chargeable work under cover needs approval:** a service invoice with a value on a machine under warranty or AMC gives an approval reason.
- **Oil test verdict:** BDV (≥ `oil.bdvMinKv`, default 60 kV) and moisture (≤ `oil.ppmMax`, 15 ppm), plus acidity (≤ 0.2 mg KOH/g), IFT (≥ 22 mN/m) and tan delta when limits are set. Readings after filtration decide; with no "after" reading, nothing is judged.
- **AMC visit plan:** visits spread evenly over the contract, each in the middle of its slot. **Billing plan:** upfront, quarterly or half-yearly instalments, with the rounding difference on the last. **Renewal:** days left and whether the notice period (`amc.renewalNoticeDays`, 30) has started.

**Engine hooks (`apps/api/src/modules/service/`):**
- **Service ticket:**
  - On save, the machine's cover is stored on the ticket.
  - Approval sets stage OPEN (or ASSIGNED when an engineer is chosen) and notifies the service managers. The engineer gets a notification linking to their phone screen.
  - **Assign engineer** (`POST service/tickets/:id/assign`) re-assigns with a visit date.
- **Visit report** (ST → SVR):
  - Engineer, visit date and cover come from the ticket.
  - Spares lines need an item, a quantity and the van / store they came from. Approval takes them out of that store (no negative stock, as everywhere).
  - The machine gets a SERVICE timeline entry and its last maintenance date. The ticket becomes VISITED.
- **Oil test report** (SVR → OTR): the verdict is stored on submit. Approval sets stage PASS / FAIL and records an OIL_TEST timeline entry.
- **Service invoice** (SVR → TI, kind SERVICE): spares lines are copied; add labour. If the machine is under warranty or AMC and the invoice has a value, **approval by the service manager or a director** is needed, with the reason shown.
- **AMC contract:**
  - Every line needs a machine. The dates and visits per year must make sense. A machine cannot be on two overlapping AMCs.
  - Approval stores the visit and billing plans (stage ACTIVE) and records the AMC on each machine's timeline.
  - **AMC → TI** bills the next instalment not yet invoiced (SAC 998719). **AMC → ST** schedules the next preventive visit (kind AMC visit, "visit n of N"). Neither uses up the AMC line quantity.
  - A daily job (after 07:00 IST) notifies service and sales managers of visits due this week and renewals in the notice period. `SERVICE_REMINDER_JOB=off` turns it off.
- **Endpoints:**
  - `GET service/coverage/:machineId`
  - `GET service/my-jobs` (`?all=1` for managers)
  - `POST service/tickets/:id/visit`: the engineer's one-screen report. It makes and submits the visit report, and an oil test when readings are given.
  - `GET service/amc/:id/plan`
  - `GET service/amc/due`

**Screens:**
- **My jobs** (`/m/jobs`, built for a phone): the engineer's open jobs, critical first, with site, phone and cover. Opening a job gives the visit form: arrived / left (with *Now*), work done, litres, customer signature name, oil readings, spares from the van. One button submits.
- Cover banner on tickets, visit reports and service invoices (amber when a chargeable invoice will need approval).
- *Service job* panel on the ticket with **Assign engineer**.
- *Oil test result* table on oil test reports.
- *AMC plan* on contracts: visits with their tickets (overdue in red), instalments with their invoices, renewal warning.
- **AMC visits & renewals** (Service menu).

**Seed:**
- Service engineer `vikram.patel@sumeshpetroleum.com` / `Service@123`, with access to both companies.
- AMC item `AMC-OFM` (SAC 998719, 18%).

**Fixes:**
- The rent billing job looked up the administrator with a field that does not exist; it now uses `status: 'ACTIVE'`.
- The AMC grid showed the machine twice (serial column and machine column).

### How to test

```bash
npm run db:seed && npm run build
python3 scripts/smoke-v2.py && python3 scripts/demo-v2.py
```

1. New **Service ticket** for a machine in warranty: the green banner shows the cover. Submit, then **Assign engineer** → Vikram Patel.
2. Sign in as `vikram.patel@sumeshpetroleum.com` on a phone (or a narrow window) and open **/m/jobs**. Open the job, fill in the work done, BDV 32 → 72 kV and moisture 38 → 8 ppm, add a spare from the main store, then **Submit visit report**.
3. Back as admin: the ticket is *visited*. The visit report took the spare out of stock. The oil test passed, and the machine timeline shows both.
4. From the visit report, **F9** → *Oil test report* with BDV after 45: it fails, and the table shows why.
5. **F9** → *Create service invoice*, add a labour line and submit: it waits for approval because the machine is under warranty.
6. New **AMC contract**: one year, 4 visits, quarterly billing, ₹60,000. Submit: the AMC plan shows 4 visits and 4 instalments of ₹15,000. A second AMC for the same machine is refused.
7. **F9** → *Create AMC invoice* (₹17,700 with GST); again for instalment 2. **F9** → *Schedule AMC visit* gives "visit 1 of 4".
8. Service → **AMC visits & renewals**.

Automated checks:
- Domain: 104 tests, 7 new: cover ×2, oil verdict ×2, visit plan, billing plan, renewal.
- `smoke-v2.py`: 20 new Phase 6 checks.
- `demo-v2.py`: service lane (AMC, instalment, visit ticket, engineer visit with oil test).

### Known gaps

- The phone screen is a responsive page inside the app, not an offline app. It needs a signal on site. Photos are attached through the document's Files panel on the desktop form.
- The customer's signature is a typed name, not a drawn signature.
- Notifications are stored for the bell. The bell screen, e-mail and WhatsApp come in Phase 8.
- Service vans are ordinary stores: create a store per van to track van stock.
- The AMC value is billed per instalment. Visits beyond the plan (breakdowns) are raised as tickets and invoiced under the cover approval rule.

## Phase 7 — Machine timeline, costing, finance, statutory, HR basics

### What was built

**Rules in `packages/domain/src/ledger.ts`** (pure, unit-tested):
- **Chart of control accounts** (27 accounts): bank, cash, debtors, GST input / output by head, GST under reverse charge, TDS receivable / payable, creditors, rental security deposits (a liability), sales, rent, service and AMC income, other income, purchases, expense heads and round off.
- **The journal each document posts when approved:**
  - Tax invoice / debit note: debtors Dr; income Cr by invoice kind (machine sale → sales, rent → rent income, service → service income, AMC → AMC income, damage → other income); output CGST / SGST / IGST Cr. A credit note is the mirror.
  - Purchase bill: purchases and input GST Dr, creditors Cr. Under reverse charge, input GST Dr and GST payable (RCM) Cr, with the creditor for the bill value only. A purchase debit note is the mirror.
  - Receipt: bank (or cash) and TDS receivable Dr, debtors Cr for the gross. Payment: creditors Dr for the gross, bank and TDS payable Cr.
  - Security deposit: received → bank Dr / deposits Cr; refunded → the reverse; adjusted → deposits Dr / debtors Cr.
  - Expense: expense head and input GST Dr, cash Cr. Journal voucher: ledger codes from its lines, and it must balance.
  - Every line carries the party, the cost centre (manufacturing, rental, service, admin) and the machine, so statements, cost-centre margins and machine P&L read straight from the ledger.
  - A rounding difference under ₹1 goes to round off; anything bigger is refused.
- **Trial balance**, **profit and loss**, **ageing** (0–30 … 180+ days past due).
- **GSTR-1:** B2B invoice-wise, B2CL (inter-state to unregistered above ₹1,00,000), B2CS by place of supply and rate, credit / debit notes, HSN summary.
- **GSTR-3B:** 3.1(a) outward, 3.1(d) reverse charge, 4(A) ITC, and cash payable after set-off in the section 49A/49B order. Reverse-charge tax is always paid in cash.
- **Leave days** (Sundays and company holidays skipped, half days) and the **attendance summary**.

**API (`apps/api/src/modules/finance/`):**
- **Ledger postings:** an engine hook on TI, CN, DN, RCPT, PB, PDN, PAY, SD, EXP and JV.
  - On submit it checks the posting can be made (balanced JV, known ledger codes).
  - On approval it writes one JournalEntry with its lines.
  - Cancelling an approved document marks the entry reversed and posts the reversal (`…/REV`).
  - The chart is created on start-up.
  - **Post missing entries** (`POST finance/repost`) back-posts approved documents from before Phase 7, or imported ones. On the demo data: 246 documents posted, trial balance balanced.
- **Reports:**
  - `GET finance/trial-balance` (with P&L)
  - `GET finance/ledger/:code` (opening, running balance)
  - `GET finance/party/:type/:id` (statement of account, plus the deposit held)
  - `GET finance/ageing`
  - `GET finance/cost-centres`
  - `GET finance/accounts`
- **Statutory:**
  - `GET statutory/gstr1`
  - `GET statutory/gstr1.json` (GST offline-tool JSON: b2b, b2cl, b2cs, cdnr, hsn)
  - `GET statutory/gstr3b`
  - `GET statutory/tds` (deducted by customers / by us)
- **Costing:**
  - `GET costing/machines/:id`: cost of the machine (job-card material, else the master's original cost), income by account and direct costs from ledger lines tagged with the machine, spares used on its service visits at stock cost, margin and % of cost recovered.
  - `GET costing/machines`: the whole rental fleet.
- **HR basics:**
  - `GET/POST hr/attendance` (daily register; future dates refused)
  - `GET hr/attendance/summary` (month, working days)
  - `GET/POST hr/leaves`: apply for yourself, or HR for anyone. Sundays and holidays (`hr.holidays`) are skipped, overlaps refused, and the yearly paid allowance is `hr.leavePerYear` (18).
  - `POST hr/leaves/:id/decide`: you cannot approve your own leave. Approval marks attendance as leave and notifies the employee.

**Screens:**
- Finance menu:
  - **Trial balance & P&L**, with cost-centre margins and a link from each account to its ledger.
  - **Statement of account**.
  - **Receivables / payables ageing**.
  - **GST returns & TDS** (tabs, GSTR-1 JSON download).
  - **Rental fleet costing**.
- New **HR** menu: **Attendance** (one-click P / A / ½ / L / OD per employee, "Mark rest present", month summary) and **Leave** (apply, approve / reject).
- Machine record: new **Costing** tab. *Money over its life* now reads the ledger.

**Fixes:**
- The machine record looked for AMC dates under the wrong keys, so active AMCs were not shown.
- The damage invoice in the smoke test is now submitted, so its income reaches the machine's costing.

### How to test

```bash
npm run db:seed && npm run build
python3 scripts/smoke-v2.py && python3 scripts/demo-v2.py
```

1. Finance → **Trial balance & P&L**. If you upgraded with existing data, press **Post missing entries** once. Debits equal credits. Click *Rent income* to see each rent invoice.
2. **Statement of account** → a customer: invoices, receipts and notes with a running balance, and the deposit held.
3. New **Journal voucher**: 5230 Dr ₹750, 1110 Cr ₹700. Submit is refused. Make the credit ₹750 and submit: it appears in ledger 5230. Cancel it: the reversal appears.
4. **GST returns & TDS** for this month: B2B / B2CS / HSN, GSTR-3B cash payable, **GSTR-1 JSON** download.
5. **Rental fleet costing**, then a machine → **Costing** tab.
6. HR → **Attendance**: mark the day. Sign in as `vikram.patel@sumeshpetroleum.com` → HR → **Leave**: apply Monday to Sunday (6 days). As admin, approve: the attendance register shows L on those days.

Automated checks:
- Domain: 116 tests, 12 new: postings ×6, trial balance / P&L, ageing, GSTR-1, GSTR-3B, leave days, attendance.
- `smoke-v2.py`: 18 new Phase 7 checks.
- `demo-v2.py`: books step (repost + trial balance).

### Known gaps

- Purchases are expensed when billed. There is no perpetual inventory account, closing stock valuation in the P&L, or depreciation of the rental fleet yet; the fleet "cost recovered" uses the machine's cost.
- Bank reconciliation, the Tally export and the GSTR-2B match are not built. GSTR-3B is a working sheet: check it against GSTR-2B before filing.
- Opening balances go in through a journal voucher against the capital account.
- The ledger accounts are shared by both companies (as masters are); the entries are per company.
- HR is attendance and leave only. Payroll, PF / ESI and salary slips are out of scope for this phase.

## Phase 8 — Smart features, notifications, WhatsApp / e-mail, dashboard

### What was built

- **Notifications inbox.** The bell in the top bar shows the unread count, refreshed every minute, and the latest ten. The **Notifications** page lists all of them. You can mark one or all read, snooze one for 24 hours, and set preferences: daily summary e-mail, reminders, information messages. Engine events already create these notifications (approvals, rent, service, leave and so on).
- **Send a document by e-mail or WhatsApp.** A **Send** button appears on every approved document that has a customer or vendor.
  - The form fills in the party's e-mail or mobile number and its contacts, plus a ready message with the document number, date and amount in ₹ (Indian format).
  - The PDF is attached.
  - You press Send, then confirm "Yes, send to …". Nothing is sent automatically, and the AI assistant has no tool that sends.
  - Every send is saved on the document ("Sent before") and in the audit log.
  - Sending is refused for drafts, cancelled documents, and e-invoice-applicable invoices that do not yet have an IRN.
  - Without SMTP or WhatsApp keys the gateway runs in **sandbox** mode: the send is logged and marked as sandbox, and nothing leaves the server.
  - With keys it uses SMTP (nodemailer) and the Meta WhatsApp Cloud API (media upload, then a document message).
- **Smart alerts** (`packages/domain/src/engage.ts`), shown on the dashboard and filtered by the user's permissions:
  - overdue receivables, with how many are more than 30 days late
  - service tickets not attended (critical / older than 2 days)
  - documents waiting for approval
  - rent periods due for invoicing
  - purchase bills due this week
  - items at or below reorder level
  - follow-ups due
  - AMC visits due and renewals
  - warranties ending within 30 days

  Each alert has an icon and a label, so its level never depends on colour alone.
- **Dashboard insights**, also permission-aware:
  - billing by month for the last 13 months (taxable value, net of credit notes; hover a month for the sales / rent / service split, or switch to a table)
  - cash and bank balance from the books
  - payables
  - receivables older than 60 days
  - GST payable this month
  - rental fleet on hire, as a percentage
  - top 5 customers this FY
  - service tickets by stage

  A sales user does not see cash, GST or payables.
- **Daily digest** at about 07:30 IST, for each company. Every active user gets an in-app summary of the alerts their role can see. Users who turned on *daily summary* also get it by e-mail. An admin can run it by hand (`POST /dashboard/digest`). Set `DIGEST_JOB=off` to stop it.

### How to test

1. Open the dashboard: the alerts, the monthly chart (hover a column; **Show as table**), the tiles and the top customers.
2. Click the bell, then **Open inbox**. Snooze a notification and turn on *E-mail me a daily summary*.
3. Open an approved quotation and click **Send**. Pick WhatsApp, check the message, press **Send…** and then **Yes, send to …**. The toast says sandbox, and the send appears under "Sent before" the next time you open the dialog.
4. On a B2B tax invoice without an IRN, **Send** explains that the IRN must be generated first.
5. Sign in as `rahul.sharma@sumeshpetroleum.com`: the dashboard shows only sales-related alerts and no cash tile.

Automated checks:
- Domain: 121 tests, 5 new: number and e-mail parsing, templates, alert building, filtering by permission.
- `smoke-v2.py`: 16 new Phase 8 checks.
- `demo-v2.py`: an engage step.

### Known gaps

- WhatsApp only allows free-form messages within 24 hours of the customer's last message. Before going live, register a template for first messages, such as a "document shared" template.
- SMTP and WhatsApp were tested in sandbox only. Set the keys in `.env` and send to yourself first.
- Receipts from customers (delivery and read ticks) are not tracked back from WhatsApp.
- Notifications reach users in the app and by e-mail. There is no browser push or SMS.

## Phase 9 — AI assistant on the Claude API

### What was built

- **Claude replaces the OpenAI-compatible gateway.**
  - The official `@anthropic-ai/sdk` runs on the API server only. The key is read from `ANTHROPIC_API_KEY` and never reaches the browser.
  - The model defaults to `claude-opus-5-5`, with adaptive thinking and effort `medium`. Change them with `AI_MODEL` and `AI_EFFORT`.
  - Server-side refusal fallback is on (`fallbacks: "default"`). Set `AI_FALLBACKS=off` on platforms that don't support it.
  - The older helpers (text drafting, next actions) use the same Claude client. `AI_BASE_URL` and `AI_API_KEY` are gone.
- **The new assistant** (`/assistant`, module `apps/api/src/modules/assistant`) runs a manual tool loop, so every call can be permission-checked and logged. Its tools read data:
  - `search_erp`: customers, vendors, items, machines, document numbers
  - `list_documents` and `get_document`: any document type, through the document engine's own view permission
  - `machine_status`: where a machine is, its warranty / AMC cover today, and its latest events
  - `stock_on_hand`: needs `stores:view`
  - `party_statement`: needs `finance:view`
  - `todays_alerts`: the same role-filtered alerts as the dashboard
  - `get_form`: the fields of a document type
- **Drafts only, after a person clicks.**
  - `propose_draft` saves nothing. The rules in `packages/domain/src/assistant.ts` check a proposal before it is accepted:
    - Allowed types: lead, enquiry, quotation, SO, PI, indent, RFQ, PO, rental quotation, service ticket / quote, AMC, expense. No receipts, payments, journals, invoices or dispatch documents.
    - The user must have `module:create` for the type.
    - Fields and select values must match the form; lines need a sensible quantity, rate, discount and GST slab.
    - Customer, item and machine ids must exist.
  - The user sees a card with the totals and clicks **Create draft**. The proposal is then saved as a normal DRAFT marked "Drafted by AI — check before submitting".
  - Only the user who asked can confirm the proposal, and only in the same company. A proposal can be created once and can be dismissed.
  - The assistant has no tool that submits, approves, cancels, converts, posts, sends or deletes, and its system prompt tells users where to click instead.
- **Logging.**
  - Every Claude call writes an `AiUsageLog` row: user, time, company, model, tokens, stop reason, the tools it asked for with their inputs, and the reply. Refusals, failures, created drafts and dismissals are logged too.
  - Admins see the log at `GET /assistant/logs`.
  - Creating the draft also writes the usual audit entry, with action `AI_DRAFT`.
- **Conversations** are kept per user. Claude's response blocks, thinking blocks included, are stored and replayed unchanged on the next turn. The system prompt is cached.

### How to test

1. Put `AI_ENABLED=true` and `ANTHROPIC_API_KEY=…` in `.env` and restart the API.
2. Open **Home → AI assistant**. Ask "What needs my attention today?", "Which tax invoices are overdue?", or "Where is machine <serial> and is it under AMC?".
3. Ask "Draft a quotation for Gujarat Power for one 6000 LPH machine at 18.5 lakh". Check the card, click **Create draft** and open the quotation: it is a Draft marked as drafted by AI. Submit it yourself.
4. Sign in as the sales user and ask for a receipt or a journal: the assistant explains that it cannot draft those.
5. With `AI_ENABLED=false` the screen says the assistant is off, and the rest of the ERP is unaffected.

Automated checks:
- Domain: 126 tests, 5 new for proposal rules and totals.
- API: 12 tests. 5 new run the full tool loop with a scripted Claude client:
  - look up, propose, confirm
  - thinking blocks replayed unchanged
  - every call logged
  - permission, voucher-type and invented-id refusals
  - another user cannot confirm the proposal
  - the refusal stop reason
- `smoke-v2.py`: 6 new Phase 9 checks. They pass with AI on or off.
- The whole flow was also run through the real SDK and HTTP path against a local scripted endpoint (`ANTHROPIC_BASE_URL`).

### Known gaps

- Not yet run against the live Claude API from this sandbox, because no key was available. Try the questions above once the key is set.
- Answers arrive whole, not streamed; a long lookup shows "Looking it up…".
- The assistant does not read uploaded PDFs, such as a customer PO, for drafting yet.
- There is no monthly budget cap per user. Watch the token totals in the AI log.

---

## Phase 10 — Data migration, testing, performance, deployment

### What was built

- **Data import screen** (Settings → Data import, module `apps/api/src/modules/import`). Every import offers:
  - an Excel template
  - `.xlsx` or `.csv` upload
  - a dry run that checks every row and writes nothing
  - all-or-nothing: if any row is wrong, nothing is written and the problems are listed by row
  - an audit entry
  - duplicate protection: the same bill, opening-stock line or document reference is refused the second time

  Parsing rules live in `packages/domain/src/importing.ts`:
  - CSV with quotes
  - dates as DD-MM-YYYY, DD/MM/YY, 15-Mar-2026 or Excel serial
  - Indian amounts such as `1,18,000`
  - headers matched loosely

  The import kinds:
  - **Opening stock** (`stores:create`): item code, store, quantity, rate, batch and serial, dated the cut-over date. Serial-numbered items need one row per serial.
  - **Outstanding receivables and payables** (`finance:create`): each unpaid ST-ERP invoice or bill becomes an approved opening bill, `OB/<bill no.>`, with `kind = OPENING`.
    - It shows in ageing and party statements, and receipts and payments settle it like any bill.
    - It posts Debtors Dr / Capital Cr, or Capital Dr / Creditors Cr (`postingFor` in `ledger.ts`, with a test).
    - It is left out of GSTR-1/3B, dashboard sales and insights, because that GST was filed from ST-ERP.
  - **Open documents**: sales orders, POs, rental agreements, AMCs, quotations, enquiries and leads.
    - Rows with the same Reference become one document. Customers and vendors are matched by code, GSTIN or name; items by code; machines by serial.
    - Each comes in as a **draft** through the document engine, with the usual numbering, tax and permission checks (`module:create`). A person checks and submits it.
  - **Old tables of this database**: Lead, Quotation, SalesOrder, Invoice and PurchaseOrder are copied into the document engine as a read-only archive (`kind = LEGACY`, numbers `L/…`, status Closed or Cancelled).
    - They are linked to the customer and searchable. They post nothing and are not in GST returns.
    - Running it again copies nothing twice (`settings:edit`).
- **Performance.** The demo database was copied and grown to 120,000 documents and 240,000 lines, and the main endpoints timed:
  - Document lists, search, ageing, stock and the dashboard summary took 20–110 ms. Insights took 350 ms.
  - Dashboard alerts took 15 s. The cause was the rent billing due list, which ran several queries per live dispatch (1,220 of them), including a JSON search over every rent invoice each time. It now loads billed-up-to dates and agreements once per list, reads machine names once per dispatch and runs 8 dispatches at a time: 13.9 s → 1.6 s, with byte-identical output.
  - The AMC due list now counts tickets in one query: 1.7 s → 0.06 s, also identical.
  - Alerts now take 1.2 s.
  - The existing indexes were enough, so no new migration was needed.
- **Testing.**
  - `scripts/ui-smoke.cjs` (Playwright) signs in, opens 17 main screens and checks Ctrl+K. It fails on any page error, console error or missing heading.
  - `smoke-v2.py` has 14 new Phase 10 checks.
  - The demo script has an import step.
  - An HR smoke check that failed after many runs on one database (the yearly leave allowance was used up) now picks a random year.
- **Deployment guide** `docs/DEPLOYMENT.md`:
  - every environment variable and where its secret comes from
  - install, upgrade (`npm run db:deploy`, a new script running `prisma migrate deploy`), systemd and nginx with HTTPS
  - background jobs on one instance only, or `*_JOB=off` on the others
  - nightly `pg_dump` and upload backups, with restore steps
  - the ST-ERP cut-over checklist
  - post-deploy checks and the measured timings

### How to test

1. Open **Settings → Data import**, choose *Outstanding receivables and payables*, download the template and fill two rows:
   - one with a real customer code
   - one with a wrong code
2. Click **Check file**: row 3 is listed as a problem and nothing is written.
3. Remove the bad row and check again, then click **Import 1 row(s)**.
4. Open **Finance → Ageing**: the bill `OB/…` is there. **Statutory → GST** for that month does not include it.
5. Choose *Open sales orders* and import two rows with the same Reference: one draft SO with two lines opens from the result link.
6. In *Old records in this database*, click **Count**, then **Copy to archive**. Search for `L/INV` with Ctrl+K.

Automated checks:

```bash
npm test                                                  # domain 134 (7 new import + 1 opening posting), API 12
python3 scripts/smoke-v2.py http://127.0.0.1:4000/api     # 14 new Phase 10 checks
node scripts/ui-smoke.cjs http://127.0.0.1:3000           # every main screen, no page errors
python3 scripts/demo-v2.py                                # includes an import step
```

### Known gaps

- Opening stock adds quantities and value to the stores but posts no journal: there is no inventory account yet. Post the opening journal by hand if needed.
- Open documents come in as drafts. Running rentals and AMCs need their dispatch and visit history entered from the cut-over onward. Past rent invoices and visits are not imported.
- Pre-v2 AMC contracts and service records are not archived; only leads, quotations, sales orders, invoices and POs are. The demo database had only one old AMC.
- Imports run inside a single transaction, with a 5-minute limit and up to 5,000 rows per file. Split larger files.
