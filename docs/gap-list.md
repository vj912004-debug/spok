# Prioritised gap list — awaiting approval

**Audit date:** 2026-03-12  
**Phase 0 complete.** No implementation until you approve items below (or a subset).

**Effort key (person-days, additive on current stack):** S ≤ 2d · M 3–8d · L 9–20d · XL > 20d  

**Priority:** P1 blocks an end-to-end workflow · P2 important · P3 nice to have  

---

## Decisions required before coding (NEEDS DECISION)

| ID | Decision | Options / recommendation |
|----|----------|--------------------------|
| D1 | Shared **Machine** model | **A)** Evolve `RentalEquipment` into universal Machine (ownership Sold/Rental/Stock/Retired) · **B)** New `Machine` table + migrate FKs. Recommend **A** to avoid dual registers. |
| D2 | Document prefixes | Align `generateCode` to spec (`QT-`, `SO-`, `TKT-`…) + FY via `NumberSeries`, or keep current prefixes and document as as-built standard. |
| D3 | E-invoice / e-way | Which GSP/NIC path? Sandbox first? |
| D4 | Tally export | In scope for first approved batch? Default **out** (P3). |
| D5 | Lead channel ingest | Webhooks stubs only vs live IndiaMART/WhatsApp Business? |
| D6 | Mobile | PWA offline for engineers first (recommended) vs defer. |

State choices (or “follow recommendation”) when approving.

---

## P1 — Blocks workflows (W0–W5)

| ID | Gap | Modules | Effort | Depends |
|----|-----|---------|--------|---------|
| P1-01 | **Machine register** (serial, ownership, status, current customer/site, warranty, timeline, link SO/QC/rental/service) | M12, W1/W2/W3/W4 | L–XL | D1 |
| P1-02 | **QC final → approve → assign serial → create/update Machine** | M10, M12, W1 | M | P1-01 |
| P1-03 | Wire **NumberSeries** (FY prefix) into all document creators; concurrency-safe | M1, W5 | M | D2 |
| P1-04 | **Approval rules engine** (thresholds for discount %, PO value; no self-approval; persist decisions) | M1, M5, M7, W5 | L | — |
| P1-05 | **Credit-limit check** on SO confirm / invoice issue | M15, M6 | S–M | — |
| P1-06 | Rental **handover checklist + photos** and **return inspection vs handover** | M13, W2 | L | M3 photos |
| P1-07 | Rental **site log** (hours/litres/oil tests) + billing cycle invoice run hardening | M13, W2 | L | — |
| P1-08 | Rental **deposit ledger + settlement/refund** | M13, M15, W2 | M | — |
| P1-09 | Service **entitlement by serial** (warranty/AMC from Machine) + richer status/SLA | M14, W3 | M | P1-01 |
| P1-10 | **AMC** machine coverage, auto-schedule visits, 60/30 renewal alerts | M14, W3 | L | P1-01, jobs |
| P1-11 | **Dispatch pack**: packing list, delivery challan, transporter/LR link to SO/rental | M11, W1/W2 | L | — |
| P1-12 | **E-invoice IRN+QR** + **e-way bill** hooks | M15, M11, W1 | XL | D3 |
| P1-13 | Field-level **cost/margin hide** enforced in API responses by permission | M1, M5, M16 | M | — |
| P1-14 | Auth hardening: **2FA enroll/verify** (mandatory roles), **lockout**, session policy | M1, W5 | M | — |
| P1-15 | Domain **test suite** for GST totals, rental overlap, stock non-negative, numbering, approvals | DoD | M ongoing | each batch |

---

## P2 — Important (completeness / CRM / ops)

| ID | Gap | Modules | Effort |
|----|-----|---------|--------|
| P2-01 | Lead structured requirements + lost-reason required + server duplicate check + first-response SLA | M4, W0 | M |
| P2-02 | Quotation **versions** + BOM→quote costing assist | M5, W1 | M |
| P2-03 | SO: customer PO attach, drawing approval gate, **payment milestones**, amendments, partial dispatch | M6, W1 | L |
| P2-04 | Auto PR from BOM shortage / reorder (MRP-lite) | M7, M8, W1 | M |
| P2-05 | Incoming QC **forced** on GRN; inspection **templates** | M8, M10 | M |
| P2-06 | Production stage **templates**; material issue against WO; hold/release rules | M9 | M |
| P2-07 | Final **test certificate PDF** + calibration register | M10 | M |
| P2-08 | Commissioning report + signature → **warranty start** + **AMC offer lead** | M11, M14, W4 | M |
| P2-09 | Job-work oil filtration flow (oil in / pre / post / certificate / invoice) | M14, W3 | L |
| P2-10 | Customer **Site** master | M2 | S–M |
| P2-11 | Vendor rating + price history | M2, M7 | M |
| P2-12 | Credit/debit notes; TDS on receipts; receivables ageing buckets | M15 | M |
| P2-13 | Profitability: actual vs quoted per Machine / rental / ticket | M16 | L |
| P2-14 | Notification triggers matrix (dispatch, AMC renewal, low stock, calibration…) | M18 | M |
| P2-15 | AI tools batch: `classify_lead`, `extract_requirements`, `check_po_vs_quote`, `draft_certificate`, `draft_renewal_quote`; log prompt version + user decision | M17 | L |
| P2-16 | Engineer **PWA** offline queue (visit report, site log, sync) | M20, W3 | L | D6 |
| P2-17 | Document signed URLs (or secured download tokens) + version chain | M3 | M |
| P2-18 | Soft-delete / deactivate policy consistency + audit coverage audit | M1 | M |
| P2-19 | Roles permission-matrix **write** API + audit log **list** API; wire or remove unused `Session` / `SavedReport` / trip `linked*` | M1, M11, M19 | M |

---

## P3 — Nice to have

| ID | Gap | Modules | Effort |
|----|-----|---------|--------|
| P3-01 | IndiaMART / TradeIndia / website / WhatsApp **inbound** lead APIs | M4, W0 | L–XL | D5 |
| P3-02 | Two-way WhatsApp inbox + consent log + quiet hours enforcement | M18 | XL |
| P3-03 | Customer portal (quotes, orders, tickets, AMC, invoices) | M20 | XL |
| P3-04 | Predictions (maintenance, delivery, pricing) | M17 | L |
| P3-05 | Photo compare (handover vs return); RAG troubleshoot over manuals | M17, M13 | L |
| P3-06 | Price lists / UoM conversion master / tax master | M2 | M |
| P3-07 | Outsourced job-work challan/return | M9 | M |
| P3-08 | Tally export | M15 | M | D4 |
| P3-09 | E-signature for rental agreements | Optional | M |
| P3-10 | Machine telemetry | Optional | XL |
| P3-11 | Backup status / integration health dashboard | M1 | S |
| P3-12 | Scheduled report emails | M19 | M |
| P3-13 | Tender/RFQ tracker (sales) | M4 | M |

---

## Suggested first implementation batches (after approval)

Only start after you reply with approved IDs + D1–D6 answers.

| Batch | Scope | Approx |
|-------|-------|--------|
| **B1** | D1 Machine foundation + P1-01/P1-02 + tests | 2–3 weeks |
| **B2** | P1-03 numbering + P1-04/P1-05/P1-13/P1-14 controls | 1.5–2 weeks |
| **B3** | P1-06–P1-08 rental ops + deposit | 2 weeks |
| **B4** | P1-09–P1-10 service entitlement + AMC | 2 weeks |
| **B5** | P1-11 dispatch docs; P1-12 e-invoice if D3 ready | 2–4 weeks |
| Parallel | P1-15 tests every batch; update `coverage-matrix.md` | continuous |

---

## Out of scope for Phase 0

- No code, migrations, or dependency changes were made in this phase (docs only).  
- Existing working features must be **extended**, not rewritten, in Phase 1.

---

## Approval checklist (reply with)

```
Approve: [e.g. P1-01..P1-05, P2-01, B1]
D1: A|B
D2: spec prefixes | keep as-built
D3: defer | sandbox GSP=…
D4: in|out
D5: stubs|live
D6: PWA|defer
Notes: …
```

**UPDATE:** User approved via “start and finish all work” (2026-03-12). First implementation batch landed — see `docs/PHASE1_PROGRESS.md` and `docs/assumptions.md`. Remaining open items listed there.
