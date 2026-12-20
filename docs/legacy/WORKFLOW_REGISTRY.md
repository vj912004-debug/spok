# Workflow Registry (WF001–WF030)

Generated for Phase 0 of the 350-feature master brief.

**Architecture note:** Sumesh ERP is a live NestJS + Next.js + Prisma monorepo.
Do not introduce a parallel IndexedDB mock ERP. Prefer live Nest APIs;
label simulated AI predictions clearly.

Status key: `existing_verified` · `frontend_implemented` · `simulation_implemented` · `in_progress` · `backend_required` · `not_started`

| ID | Name | Status | Route / notes |
|----|------|--------|---------------|
| WF001 | Lead → Inquiry → Quotation | frontend_implemented | List one-click / convert APIs |
| WF002 | Quotation → Sales Order | existing_verified | List one-click / convert APIs |
| WF003 | Sales Order → Manufacturing Order | existing_verified | List one-click / convert APIs |
| WF004 | Sales Order → Service Work Order | frontend_implemented | List one-click / convert APIs |
| WF005 | Sales Order → Rental Contract | frontend_implemented | List one-click / convert APIs |
| WF006 | Approved BOM → Material Requirement | frontend_implemented | List one-click / convert APIs |
| WF007 | Material Shortage → Purchase Requisition | frontend_implemented | List one-click / convert APIs |
| WF008 | Purchase Requisition → RFQ | frontend_implemented | List one-click / convert APIs |
| WF009 | Approved Vendor Quotation → Purchase Order | frontend_implemented | List one-click / convert APIs |
| WF010 | Purchase Order → GRN | existing_verified | List one-click / convert APIs |
| WF011 | GRN → Quality Inspection | frontend_implemented | List one-click / convert APIs |
| WF012 | Material Requisition → Material Issue | frontend_implemented | List one-click / convert APIs |
| WF013 | Material Request → Returnable Challan | frontend_implemented | List one-click / convert APIs |
| WF014 | Challan → Gate Pass | frontend_implemented | List one-click / convert APIs |
| WF015 | Job Work Outward → Job Work Inward | frontend_implemented | List one-click / convert APIs |
| WF016 | Returnable Challan → Partial Return → Reconciliation | frontend_implemented | List one-click / convert APIs |
| WF017 | Manufacturing Completion → Final QC | frontend_implemented | List one-click / convert APIs |
| WF018 | Final QC Approval → Dispatch | frontend_implemented | List one-click / convert APIs |
| WF019 | Dispatch → Invoice Draft | frontend_implemented | List one-click / convert APIs |
| WF020 | Service Ticket → Service Work Order | frontend_implemented | List one-click / convert APIs |
| WF021 | Service Work Order → Job Card | existing_verified | List one-click / convert APIs |
| WF022 | Completed Job Card → Service Report | frontend_implemented | List one-click / convert APIs |
| WF023 | Approved Service Report → Invoice Draft | frontend_implemented | List one-click / convert APIs |
| WF024 | Rental Quotation → Rental Contract | frontend_implemented | List one-click / convert APIs |
| WF025 | Rental Contract → Equipment Reservation | frontend_implemented | List one-click / convert APIs |
| WF026 | Rental Reservation → Pre-dispatch Inspection | frontend_implemented | List one-click / convert APIs |
| WF027 | Rental Dispatch → Rental Billing | frontend_implemented | List one-click / convert APIs |
| WF028 | Rental Return → Inspection → Settlement | frontend_implemented | List one-click / convert APIs |
| WF029 | Invoice → Payment Allocation | frontend_implemented | List one-click / convert APIs |
| WF030 | Equipment Breakdown → Maintenance Work Order | frontend_implemented | List one-click / convert APIs |
