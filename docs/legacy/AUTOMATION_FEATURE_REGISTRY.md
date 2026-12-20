# Automation Feature Registry (AU001–AU075)

Generated for Phase 0 of the 350-feature master brief.

**Architecture note:** Sumesh ERP is a live NestJS + Next.js + Prisma monorepo.
Do not introduce a parallel IndexedDB mock ERP. Prefer live Nest APIs;
label simulated AI predictions clearly.

Status key: `existing_verified` · `frontend_implemented` · `simulation_implemented` · `in_progress` · `backend_required` · `not_started`

| ID | Name | Status | Route / notes |
|----|------|--------|---------------|
| AU001 | Automatic IndiaMART lead capture | backend_required | /automations + module events |
| AU002 | Automatic salesperson assignment | not_started | /automations + module events |
| AU003 | Automatic quotation follow-ups | frontend_implemented | /automations + module events |
| AU004 | Automatic quotation expiry reminders | frontend_implemented | /automations + module events |
| AU005 | Automatic discount approval routing | not_started | /automations + module events |
| AU006 | Automatic customer credit limit warnings | frontend_implemented | /automations + module events |
| AU007 | Automatic sales order workflow initiation | not_started | /automations + module events |
| AU008 | Automatic customer order status notifications | not_started | /automations + module events |
| AU009 | Automatic lead activity tracking | not_started | /automations + module events |
| AU010 | Automatic delivery commitment monitoring | not_started | /automations + module events |
| AU011 | Automatic BOM costing | existing_verified | /automations + module events |
| AU012 | Automatic drawing approval routing | not_started | /automations + module events |
| AU013 | Automatic engineering revision notifications | not_started | /automations + module events |
| AU014 | Automatic approved BOM linking | not_started | /automations + module events |
| AU015 | Automatic material requirement planning | frontend_implemented | /automations + module events |
| AU016 | Automatic production task generation | not_started | /automations + module events |
| AU017 | Automatic material shortage detection | frontend_implemented | /automations + module events |
| AU018 | Automatic purchase requisition drafts | not_started | /automations + module events |
| AU019 | Automatic production progress calculation | not_started | /automations + module events |
| AU020 | Automatic WIP tracking | not_started | /automations + module events |
| AU021 | Automatic production milestone monitoring | not_started | /automations + module events |
| AU022 | Automatic production delay alerts | frontend_implemented | /automations + module events |
| AU023 | Automatic job work follow-ups | not_started | /automations + module events |
| AU024 | Automatic production exception notifications | not_started | /automations + module events |
| AU025 | Automatic material reservation | not_started | /automations + module events |
| AU026 | Automatic purchase approval routing | frontend_implemented | /automations + module events |
| AU027 | Automatic supplier follow-ups | frontend_implemented | /automations + module events |
| AU028 | Automatic purchase order delivery monitoring | frontend_implemented | /automations + module events |
| AU029 | Automatic PO, GRN and invoice matching | not_started | /automations + module events |
| AU030 | Automatic reorder alerts | frontend_implemented | /automations + module events |
| AU031 | Automatic min/max stock monitoring | frontend_implemented | /automations + module events |
| AU032 | Automatic stock ageing calculations | not_started | /automations + module events |
| AU033 | Automatic shelf-life and expiry monitoring | not_started | /automations + module events |
| AU034 | Automatic stock reconciliation checks | not_started | /automations + module events |
| AU035 | Automatic material movement updates | not_started | /automations + module events |
| AU036 | Automatic challan data autofill | frontend_implemented | /automations + module events |
| AU037 | Automatic outward material tracking | frontend_implemented | /automations + module events |
| AU038 | Automatic pending return quantity calculation | frontend_implemented | /automations + module events |
| AU039 | Automatic upcoming return reminders | frontend_implemented | /automations + module events |
| AU040 | Automatic overdue challan escalation | frontend_implemented | /automations + module events |
| AU041 | Automatic serial number mismatch detection | not_started | /automations + module events |
| AU042 | Automatic partial return reconciliation | not_started | /automations + module events |
| AU043 | Automatic return date extension approval routing | not_started | /automations + module events |
| AU044 | Automatic challan closure validation | not_started | /automations + module events |
| AU045 | Automatic packing list generation | not_started | /automations + module events |
| AU046 | Automatic rental and service challan linking | frontend_implemented | /automations + module events |
| AU047 | Automatic material custody updates | frontend_implemented | /automations + module events |
| AU048 | Automatic quality inspection task generation | not_started | /automations + module events |
| AU049 | Automatic inspection checklist selection | not_started | /automations + module events |
| AU050 | Automatic tolerance validation | not_started | /automations + module events |
| AU051 | Automatic NCR generation | not_started | /automations + module events |
| AU052 | Automatic reinspection tasks | not_started | /automations + module events |
| AU053 | Automatic calibration expiry reminders | frontend_implemented | /automations + module events |
| AU054 | Automatic warranty eligibility checking | frontend_implemented | /automations + module events |
| AU055 | Automatic AMC and CMC coverage checking | frontend_implemented | /automations + module events |
| AU056 | Automatic service SLA monitoring | frontend_implemented | /automations + module events |
| AU057 | Automatic service escalation | not_started | /automations + module events |
| AU058 | Automatic AMC renewal reminders | frontend_implemented | /automations + module events |
| AU059 | Automatic service invoice drafts | not_started | /automations + module events |
| AU060 | Automatic equipment reservation | not_started | /automations + module events |
| AU061 | Automatic rental booking conflict prevention | existing_verified | /automations + module events |
| AU062 | Automatic pre-dispatch and return inspection tasks | not_started | /automations + module events |
| AU063 | Automatic rental period tracking | frontend_implemented | /automations + module events |
| AU064 | Automatic recurring rental invoice drafts | frontend_implemented | /automations + module events |
| AU065 | Automatic rental expiry reminders | frontend_implemented | /automations + module events |
| AU066 | Automatic off-hire task generation | not_started | /automations + module events |
| AU067 | Automatic damage charge draft calculations | not_started | /automations + module events |
| AU068 | Automatic preventive maintenance scheduling | not_started | /automations + module events |
| AU069 | Automatic running-hour-based maintenance triggers | not_started | /automations + module events |
| AU070 | Automatic GST and accounting calculations | existing_verified | /automations + module events |
| AU071 | Automatic outstanding payment reminders | frontend_implemented | /automations + module events |
| AU072 | Automatic attendance, payroll and leave calculations | backend_required | /automations + module events |
| AU073 | Automatic employee onboarding and offboarding tasks | not_started | /automations + module events |
| AU074 | Automatic insurance, license and compliance reminders | not_started | /automations + module events |
| AU075 | Automatic daily/weekly/monthly management reports | not_started | /automations + module events |
