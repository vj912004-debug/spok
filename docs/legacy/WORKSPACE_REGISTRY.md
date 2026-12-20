# Workspace Registry (WS001–WS025)

Generated for Phase 0 of the 350-feature master brief.

**Architecture note:** Sumesh ERP is a live NestJS + Next.js + Prisma monorepo.
Do not introduce a parallel IndexedDB mock ERP. Prefer live Nest APIs;
label simulated AI predictions clearly.

Status key: `existing_verified` · `frontend_implemented` · `simulation_implemented` · `in_progress` · `backend_required` · `not_started`

| ID | Name | Status | Route / notes |
|----|------|--------|---------------|
| WS001 | Executive Command Center | frontend_implemented | /executive |
| WS002 | My Smart Workspace | existing_verified | /workspace |
| WS003 | Smart Priority Center | frontend_implemented | /priorities |
| WS004 | Central Approval Inbox | existing_verified | /approvals |
| WS005 | Business Risk Radar | frontend_implemented | /risk-radar |
| WS006 | Enterprise Intelligence Center | existing_verified | /intelligence |
| WS007 | Visual Automation Studio | frontend_implemented | /automations |
| WS008 | AI Document Intelligence Center | frontend_implemented | /document-intelligence |
| WS009 | Business Simulation Lab | frontend_implemented | /simulation |
| WS010 | Process Intelligence Center | frontend_implemented | /process-intelligence |
| WS011 | Customer 360° | existing_verified | /customers/[id] |
| WS012 | Vendor 360° | frontend_implemented | /vendors/[id] |
| WS013 | Equipment 360° | existing_verified | /equipment/[id] |
| WS014 | Order 360° | frontend_implemented | /sales-orders/[id] |
| WS015 | Material 360° | frontend_implemented | /products/[id] |
| WS016 | Manufacturing Digital Passport | frontend_implemented | /production/passport |
| WS017 | Equipment Digital Twin | frontend_implemented | /equipment/[id]/twin |
| WS018 | Challan Command Center | existing_verified | /challans |
| WS019 | Production Planning Board | frontend_implemented | /production |
| WS020 | Service Engineer Dispatch Board | frontend_implemented | /services/field |
| WS021 | Rental Fleet Availability Center | existing_verified | /rental-calendar |
| WS022 | Warehouse Operations Center | frontend_implemented | /inventory |
| WS023 | Gate Security Workspace | frontend_implemented | /gate |
| WS024 | Exception Management Center | frontend_implemented | /exceptions |
| WS025 | Business Opportunity Center | frontend_implemented | /pipeline |
