# Workflow gaps — W0–W5

**Audit date:** 2026-03-12  
**Legend:** **supported** | **partially supported** | **not supported**  
Each chain lists where it breaks.

---

## W0 Lead intake (all lines)

| Step | Status | Evidence / break |
|------|--------|------------------|
| Lead arrives (portal/channel ingest) | **not supported** | Manual `/leads/new` only; no IndiaMART/WhatsApp/email webhooks |
| AI classifies Buy/Rent/Service | **partially supported** | User picks `LeadCategory`; no `classify_lead` tool |
| Extracts requirements | **partially supported** | Free-text `requirementNotes`; no structured extract tool |
| Asks for missing info | **not supported** | No guided missing-field agent loop |
| Duplicate check | **partially supported** | Client-side hint on create form; no server enforce |
| Score and route | **partially supported** | AI score suggestion; manual `assignedToId` |
| Instant first reply | **partially supported** | `followup_message` draft assist; not auto-sent |
| Follow-up cadence | **partially supported** | `followUpDate` + activities; no cadence engine |
| Convert to customer | **supported** | `POST /leads/:id/convert` → Customer + optional WON |

**Chain break:** inbound capture → AI classify/extract → SLA first response. Manual CRM works from create → convert.

---

## W1 Manufacturing (sale)

| Step | Status | Evidence / break |
|------|--------|------------------|
| Technical review | **partially supported** | Notes/activities; no formal tech-review gate |
| Costing from BOM | **partially supported** | BOM costing; quote lines not auto-built from BOM |
| Quote versioned + approval | **partially supported** | Quote + approve status/inbox; **no versions** |
| Follow-up | **partially supported** | Activities / AI draft |
| Customer PO vs quote check | **not supported** | No `check_po_vs_quote`; PO as generic Document |
| Drawing approval | **not supported** | Drawing fields on Product only |
| Order confirmation + delivery date | **partially supported** | SO `deliveryDate` + CONFIRMED; no OC document send |
| Payment milestones | **not supported** | — |
| Material planning BOM vs stock | **partially supported** | Reservations / low stock; no full explosion MRP |
| Requisition / RFQ / PO | **supported** | Purchase module |
| GRN + incoming inspection | **partially supported** | GRN done; incoming QC record exists but not forced on GRN |
| Work order + job cards (stages) | **partially supported** | ProductionOrder + stage WorkOrders; templates soft |
| In-process checks | **partially supported** | QC type IN_PROCESS |
| Final test | **partially supported** | FINAL QC + JSON parameters |
| QC approval assigns serial + creates Machine | **not supported** | **Break:** no Machine create from QC; serial not gated |
| Packing, GST invoice, e-invoice, e-way, dispatch | **partially supported** | Invoice+GST PDF; logistics trips; **no e-invoice/e-way/packing** |
| Installation / commissioning | **partially supported** | Service types; no structured report+signature |
| Warranty starts | **not supported** | No warranty period start on commissioning |
| Milestone payments | **not supported** | — |
| Feedback → AMC offer | **not supported** | No auto AMC lead from commissioning |

**Chain break (critical):** QC → Machine serial register → dispatch docs → warranty/AMC. Purchase and shop-floor basics exist; finished-good identity and GST e-compliance do not.

---

## W2 Rental

| Step | Status | Evidence / break |
|------|--------|------------------|
| Availability check | **supported** | Availability API + calendar; overlap blocked |
| Rental quote | **partially supported** | Rates on equipment; booking/quotation type RENTAL |
| Customer risk check | **not supported** | — |
| Contract + deposit | **partially supported** | Agreement + deposit fields; no e-sign / deposit ledger |
| Pre-dispatch checklist + photos | **not supported** | **Break** |
| Challan | **not supported** | — |
| Start-up report | **not supported** | — |
| Daily site logs | **not supported** | **Break** |
| Invoice per billing cycle | **partially supported** | Rental billing → invoice |
| Extension / early return | **partially supported** | Return date/status |
| Return inspection vs handover | **not supported** | **Break** |
| Settlement + deposit refund | **not supported** | — |
| Reconditioning → Available | **not supported** | Status can be set manually; no job workflow |

**Chain break:** post-confirm operational loop (handover → site log → return inspection → settlement → reconditioning). Booking + billing skeleton works.

---

## W3 Service

### Ticket

| Step | Status | Evidence / break |
|------|--------|------------------|
| Ticket intake | **partially supported** | Manual ServiceRequest |
| Machine by serial | **partially supported** | Free-text `serialNumber`; not FK to Machine |
| Warranty/AMC entitlement | **partially supported** | Manual strings; no auto entitlement |
| Triage / priority / SLA | **partially supported** | Priority; no SLA clock |
| Remote troubleshooting | **partially supported** | AI chat; no RAG manuals |
| Engineer assignment | **supported** | |
| Parts preparation | **not supported** | Text notes only |
| Site visit mobile offline | **partially supported** | Field page; **no offline PWA** |
| Chargeable quote → invoice | **partially supported** | Separate quote/invoice modules; weak link |
| Closure + feedback | **partially supported** | COMPLETED status; feedback unstructured |

### AMC

| Step | Status | Evidence / break |
|------|--------|------------------|
| Offer at commissioning | **not supported** | |
| Contract | **partially supported** | `AmcContract` customer-level |
| Auto-scheduled visits | **not supported** | |
| Reminders / invoice | **partially supported** | Manual; notifications stubs |
| Renewal 60/30 | **not supported** | |

### Job work (oil filtration)

| Step | Status | Evidence / break |
|------|--------|------------------|
| Quote → oil in → pre → process → post → certificate → invoice | **not supported** as connected flow | Type OIL_FILTRATION exists; steps not modelled |

**Chain break:** serial→entitlement, offline visit, AMC scheduling, job-work certificate chain.

---

## W4 Cross-links

| Link | Status | Notes |
|------|--------|-------|
| Commissioning → warranty + AMC lead | **not supported** | |
| Service tickets → spares sales | **not supported** | |
| Repeat faults → engineering flag | **not supported** | |
| Frequent renters → purchase quote | **not supported** | |
| Every rental return → inspection + reconditioning | **not supported** | |
| Retired rental → sold used | **not supported** | Ownership transfer history missing |
| Every sale/rental/service doc → Machine | **not supported** | No shared Machine; rental equipment only |

---

## W5 Controls

| Control | Status | Notes |
|---------|--------|-------|
| Approvals (discount, PO value, deposit waiver, credit override, test cert, disputed settlement) | **partially supported** | Inbox for quote/PR/PO/BOM only; no rule thresholds |
| Audit trail every change | **partially supported** | AuditLog present; not proven on every entity |
| Role + field-level permissions | **partially supported** | Module RBAC done; field-level weak |
| Soft delete | **partially supported** | Masters deactivate; others vary |
| FY document numbers | **partially supported** | `NumberSeries.yearPrefix` unused by `generateCode` |
| GST rules | **partially supported** | CGST/SGST/IGST calc; no e-invoice |
| AI human-in-the-loop | **supported** (policy) | Drafts labelled; tools permission-gated; no silent finance mutations |

---

## Demo script readiness

An end-to-end **demo script with seed data for W0–W5** is **not** runnable as specified today. Closest happy paths:

1. Lead → convert → quotation → sales order → production → QC record → invoice (manual hops; no Machine).
2. Equipment → booking (no overlap) → rental billing invoice.
3. Service request → job card → complete.

Everything else in W1–W4 after those cores is broken or manual.
