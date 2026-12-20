# Business Workflows

**Updated:** 2026-12-12  
**Diagrams:** `docs/WORKFLOW_DIAGRAMS.md`  
**Gaps:** `docs/workflow-gaps.md`

---

## Manufacturing (sale)

Customer Enquiry → CRM Qualification → Product Selection → BOM Costing → Quotation → Quotation Approval → Customer PO → Sales Order → Drawing Approval → Production Planning → MRP → Purchase if required → Work Order → Material Issue → Job Cards → Production → Outsourced ops if required → Final Quality → Finished Goods → Machine Registration → Packing → Dispatch → Installation/Commissioning → Invoice → Payment → Warranty / After-Sales.

**As-built support:** Strong through quote/SO/purchase/production/QC; Machine registration on FINAL PASS started; dispatch challan stubs; drawing approval / milestones / FG receipt docs still thin.

---

## Rental

Rental Enquiry → Assessment → Fleet Availability → Quotation → Approval → Booking → Contract → Security Deposit → Handover Inspection → Dispatch → Active Rental → Site Logs → Recurring Billing → Extension if required → Return → Inspection → Damage/Reconditioning → Final Billing → Deposit Settlement → Payment → Closure → Machine Available.

**As-built support:** Availability + overlap block, booking, agreement, billing, handover, site logs, settlement/reconditioning path started; photo evidence and deposit ledger depth remain open.

---

## Service

Complaint → Ticket → Machine History → Warranty/AMC Check → Assessment → Quotation if billable → Service Order → Engineer Assignment → Job Card → Site Visit → Spare Issue → Execution → Report → Customer Ack → Approval → Invoice if applicable → Payment → Machine History → PM/AMC follow-up.

**As-built support:** Tickets, assignment, job cards, AMC machine links, entitlement helpers, field screen; structured assessment/order chain and job-work oil filtration incomplete.

---

## Purchase

PR → Approval → RFQ → Vendor Quotations → Comparison → Selection → PO Approval → GRN → Quality Inspection → Vendor Bill → Payment Approval → Payment.

**As-built support:** PR/RFQ/VQ/PO/GRN live; comparison UX and vendor rating depth partial; incoming QC not always forced.

---

## AI assistance

Employee Input/Document → AI Interpretation → Authorized Data Retrieval → Structured Suggestions → Employee Review → Editable Form → Backend Validation → Employee Confirmation → Required Approval → Posting → Audit.

**Hard rule:** AI never bypasses employee verification or posts finance/inventory/approvals independently.

---

## Guided next-action examples

| Context | Next actions (when rules allow) |
|---------|----------------------------------|
| Qualified lead | Create enquiry / quotation |
| Approved quotation | Convert to sales order / rental booking / service order |
| Confirmed SO | Drawing approval → production plan |
| Material shortage | Create PR draft |
| FINAL QC pass | Register machine → dispatch |
| Active rental nearing end | Extension or return inspection |
| Closed service job | Invoice if billable → update machine history |
