#!/usr/bin/env python3
"""Generate Phase-0 feature registries for the 350-entry smart brief.

Statuses (current phase = live Nest + Next, not a parallel mock ERP):
  existing_verified | frontend_implemented | simulation_implemented |
  backend_required | in_progress | not_started
"""
from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"

# Known live / partial from audit (override defaults)
OVERRIDES: dict[str, str] = {
    # Smart S001–S075
    "S001": "existing_verified",
    "S002": "existing_verified",
    "S003": "existing_verified",
    "S004": "frontend_implemented",  # /workspace + dashboards
    "S005": "existing_verified",
    "S006": "existing_verified",
    "S007": "existing_verified",
    "S008": "frontend_implemented",  # RecordTabs from recent 360s
    "S009": "frontend_implemented",  # ⌘K + ⌘/ shortcuts help
    "S010": "frontend_implemented",  # RecordPreviewDrawer on customers
    "S011": "frontend_implemented",  # Customer 360 split-screen
    "S012": "frontend_implemented",  # ListViewPicker + preferences/list-views
    "S013": "frontend_implemented",  # EntityAuditTimeline on SO / twin
    "S014": "frontend_implemented",  # DataTable column picker (A.14)
    "S015": "frontend_implemented",
    "S016": "frontend_implemented",
    "S017": "frontend_implemented",  # drafts: quotes/SO/purchase/leads/vendors/customers/invoices
    "S018": "frontend_implemented",  # copy previous invoice
    "S019": "frontend_implemented",  # workspace recently used
    "S020": "frontend_implemented",
    "S022": "frontend_implemented",  # bulk deactivate customers
    "S023": "frontend_implemented",  # DataTable CSV + customers/vendors
    "S024": "existing_verified",
    "S025": "frontend_implemented",  # GSTIN dup customers + vendors
    "S026": "existing_verified",
    "S028": "frontend_implemented",  # useUnsavedWarning on invoice create
    "S029": "existing_verified",
    "S031": "existing_verified",
    "S032": "frontend_implemented",
    "S033": "frontend_implemented",
    "S035": "frontend_implemented",  # OrderJourney on SO 360
    "S037": "existing_verified",
    "S038": "existing_verified",
    "S039": "frontend_implemented",
    "S040": "frontend_implemented",
    "S041": "frontend_implemented",
    "S044": "frontend_implemented",
    "S045": "frontend_implemented",  # mailto / wa.me share drafts
    "S050": "frontend_implemented",  # documents drag-drop + multi upload
    "S051": "frontend_implemented",
    "S052": "frontend_implemented",
    "S054": "frontend_implemented",
    "S057": "frontend_implemented",  # production schedule strip (lite)
    "S059": "frontend_implemented",
    "S060": "frontend_implemented",
    "S061": "frontend_implemented",
    "S062": "existing_verified",
    "S063": "frontend_implemented",
    "S066": "frontend_implemented",
    "S070": "frontend_implemented",
    "S071": "frontend_implemented",
    "S075": "frontend_implemented",
    # Automation AU — many need backend jobs; some rules live
    "AU003": "frontend_implemented",  # seed template
    "AU004": "frontend_implemented",
    "AU006": "frontend_implemented",
    "AU011": "existing_verified",
    "AU015": "frontend_implemented",
    "AU017": "frontend_implemented",
    "AU022": "frontend_implemented",
    "AU026": "frontend_implemented",
    "AU027": "frontend_implemented",
    "AU028": "frontend_implemented",
    "AU030": "frontend_implemented",
    "AU031": "frontend_implemented",
    "AU036": "frontend_implemented",
    "AU037": "frontend_implemented",
    "AU038": "frontend_implemented",
    "AU039": "frontend_implemented",
    "AU040": "frontend_implemented",
    "AU046": "frontend_implemented",
    "AU047": "frontend_implemented",
    "AU053": "frontend_implemented",
    "AU054": "frontend_implemented",
    "AU055": "frontend_implemented",
    "AU056": "frontend_implemented",
    "AU058": "frontend_implemented",
    "AU061": "existing_verified",
    "AU063": "frontend_implemented",
    "AU064": "frontend_implemented",
    "AU065": "frontend_implemented",
    "AU070": "existing_verified",
    "AU071": "frontend_implemented",
    # AI — assist/search live; most predictive = backend_required
    "AI019": "frontend_implemented",
    "AI028": "frontend_implemented",
    "AI014": "simulation_implemented",
    "AI015": "simulation_implemented",
    "AI001": "simulation_implemented",
    "AI002": "simulation_implemented",
    "AI003": "simulation_implemented",
    "AI012": "simulation_implemented",
    # Engines
    "EN001": "frontend_implemented",  # /intelligence aggregates live KPIs
    "EN005": "frontend_implemented",
    "EN007": "existing_verified",
    "EN008": "frontend_implemented",
    "EN009": "frontend_implemented",
    "EN011": "frontend_implemented",
    "EN015": "frontend_implemented",  # /simulation
    "EN016": "frontend_implemented",  # simulation lift control
    "EN017": "frontend_implemented",  # /process-intelligence
    "EN019": "existing_verified",
    "EN020": "frontend_implemented",
    "EN023": "frontend_implemented",
    "EN025": "frontend_implemented",
    # Workspaces
    "WS001": "frontend_implemented",
    "WS002": "existing_verified",
    "WS003": "frontend_implemented",
    "WS004": "existing_verified",
    "WS005": "frontend_implemented",
    "WS006": "existing_verified",
    "WS007": "frontend_implemented",
    "WS008": "frontend_implemented",
    "WS009": "frontend_implemented",  # /simulation
    "WS010": "frontend_implemented",  # /process-intelligence
    "WS011": "existing_verified",
    "WS012": "frontend_implemented",
    "WS013": "existing_verified",
    "WS014": "frontend_implemented",
    "WS015": "frontend_implemented",
    "WS016": "frontend_implemented",  # /production/passport
    "WS017": "frontend_implemented",  # /equipment/[id]/twin
    "WS018": "existing_verified",
    "WS019": "frontend_implemented",
    "WS020": "frontend_implemented",
    "WS021": "existing_verified",
    "WS022": "frontend_implemented",
    "WS023": "frontend_implemented",
    "WS024": "frontend_implemented",
    "WS025": "frontend_implemented",
    "EN013": "frontend_implemented",
    "EN022": "frontend_implemented",
    # Workflows
    "WF001": "frontend_implemented",
    "WF002": "existing_verified",
    "WF003": "existing_verified",
    "WF004": "frontend_implemented",
    "WF005": "frontend_implemented",
    "WF006": "frontend_implemented",
    "WF007": "frontend_implemented",
    "WF008": "frontend_implemented",
    "WF009": "frontend_implemented",
    "WF010": "existing_verified",
    "WF011": "frontend_implemented",
    "WF012": "frontend_implemented",
    "WF013": "frontend_implemented",
    "WF014": "frontend_implemented",
    "WF015": "frontend_implemented",
    "WF016": "frontend_implemented",
    "WF017": "frontend_implemented",
    "WF018": "frontend_implemented",
    "WF019": "frontend_implemented",
    "WF020": "frontend_implemented",
    "WF021": "existing_verified",
    "WF022": "frontend_implemented",
    "WF023": "frontend_implemented",
    "WF024": "frontend_implemented",
    "WF025": "frontend_implemented",
    "WF026": "frontend_implemented",
    "WF027": "frontend_implemented",
    "WF028": "frontend_implemented",
    "WF029": "frontend_implemented",
    "WF030": "frontend_implemented",
    # Security
    "SEC001": "frontend_implemented",
    "SEC002": "existing_verified",
    "SEC003": "existing_verified",
    "SEC004": "frontend_implemented",
    "SEC005": "frontend_implemented",  # AI sources on assist
    "SEC006": "frontend_implemented",  # AI confidence on assist
    "SEC007": "frontend_implemented",  # impact indicators on /settings/ai
    "SEC008": "existing_verified",
    "SEC009": "frontend_implemented",
    "SEC013": "frontend_implemented",
    "SEC014": "frontend_implemented",
    "SEC017": "frontend_implemented",
    "SEC018": "frontend_implemented",
    "SEC019": "frontend_implemented",
    "S034": "frontend_implemented",  # audit timelines on 360s
    "S036": "frontend_implemented",  # workflow steppers on 360s
    "SEC010": "frontend_implemented",
    "SEC011": "existing_verified",
    "SEC012": "frontend_implemented",
    "SEC015": "existing_verified",
    "SEC016": "existing_verified",
    "SEC020": "existing_verified",
}

SMART = [
    (1, "Global search"),
    (2, "Command palette"),
    (3, "Global quick-create"),
    (4, "Personalized employee dashboards"),
    (5, "Role-based sidebar"),
    (6, "Favorite modules and records"),
    (7, "Recently opened records"),
    (8, "Multiple record tabs"),
    (9, "Keyboard shortcuts"),
    (10, "Quick record preview drawer"),
    (11, "Split-screen editing"),
    (12, "Saved filters and custom views"),
    (13, "Customizable table columns"),
    (14, "Drag-and-drop dashboard widgets"),
    (15, "Light, dark and system themes"),
    (16, "Smart form autofill"),
    (17, "Automatic draft saving and recovery"),
    (18, "Copy previous transactions"),
    (19, "Recently used item suggestions"),
    (20, "Dependent dropdowns"),
    (21, "Inline table editing"),
    (22, "Bulk record operations"),
    (23, "Excel import and export"),
    (24, "Smart field validation"),
    (25, "Duplicate record validation"),
    (26, "Unsaved-change warnings"),
    (27, "Undo eligible non-posted actions"),
    (28, "Automatic calculations"),
    (29, "Automatic document numbering"),
    (30, "Reusable transaction templates"),
    (31, "One-click document conversions"),
    (32, "Automatic data transfer between modules"),
    (33, "Related document linking"),
    (34, "Interactive transaction timelines"),
    (35, "Complete order journey tracking"),
    (36, "Visual business workflow tracking"),
    (37, "Contextual next-step actions"),
    (38, "Centralized approval inbox"),
    (39, "Centralized task management"),
    (40, "Smart priority dashboard"),
    (41, "Automatic PDF generation"),
    (42, "Customizable document templates"),
    (43, "QR-enabled documents"),
    (44, "One-click printing and downloading"),
    (45, "One-click email and WhatsApp sharing"),
    (46, "Digital signature integration"),
    (47, "Document version management"),
    (48, "Document revision comparison"),
    (49, "Side-by-side document preview"),
    (50, "Drag-and-drop document uploads"),
    (51, "Barcode and QR scanning"),
    (52, "Real-time stock availability"),
    (53, "Serial and batch tracking"),
    (54, "Material custody tracking"),
    (55, "Customer-owned material tracking"),
    (56, "Partial challan return processing"),
    (57, "Production Gantt charts"),
    (58, "Drag-and-drop production planning"),
    (59, "Digital shop-floor job cards"),
    (60, "Digital quality inspection checklists"),
    (61, "Service engineer dispatch board"),
    (62, "Interactive rental availability calendar"),
    (63, "Equipment digital passport"),
    (64, "Digital proof of delivery"),
    (65, "Planned versus actual costing"),
    (66, "Mobile-responsive ERP"),
    (67, "Mobile gate pass verification"),
    (68, "Mobile material issue and return"),
    (69, "Mobile stock counting"),
    (70, "Mobile service job cards"),
    (71, "Mobile approval actions"),
    (72, "GPS-enabled site check-in"),
    (73, "Photo-based inspections"),
    (74, "Customer digital acknowledgement"),
    (75, "Offline data entry and controlled sync"),
]

AUTO = [
    (1, "Automatic IndiaMART lead capture"),
    (2, "Automatic salesperson assignment"),
    (3, "Automatic quotation follow-ups"),
    (4, "Automatic quotation expiry reminders"),
    (5, "Automatic discount approval routing"),
    (6, "Automatic customer credit limit warnings"),
    (7, "Automatic sales order workflow initiation"),
    (8, "Automatic customer order status notifications"),
    (9, "Automatic lead activity tracking"),
    (10, "Automatic delivery commitment monitoring"),
    (11, "Automatic BOM costing"),
    (12, "Automatic drawing approval routing"),
    (13, "Automatic engineering revision notifications"),
    (14, "Automatic approved BOM linking"),
    (15, "Automatic material requirement planning"),
    (16, "Automatic production task generation"),
    (17, "Automatic material shortage detection"),
    (18, "Automatic purchase requisition drafts"),
    (19, "Automatic production progress calculation"),
    (20, "Automatic WIP tracking"),
    (21, "Automatic production milestone monitoring"),
    (22, "Automatic production delay alerts"),
    (23, "Automatic job work follow-ups"),
    (24, "Automatic production exception notifications"),
    (25, "Automatic material reservation"),
    (26, "Automatic purchase approval routing"),
    (27, "Automatic supplier follow-ups"),
    (28, "Automatic purchase order delivery monitoring"),
    (29, "Automatic PO, GRN and invoice matching"),
    (30, "Automatic reorder alerts"),
    (31, "Automatic min/max stock monitoring"),
    (32, "Automatic stock ageing calculations"),
    (33, "Automatic shelf-life and expiry monitoring"),
    (34, "Automatic stock reconciliation checks"),
    (35, "Automatic material movement updates"),
    (36, "Automatic challan data autofill"),
    (37, "Automatic outward material tracking"),
    (38, "Automatic pending return quantity calculation"),
    (39, "Automatic upcoming return reminders"),
    (40, "Automatic overdue challan escalation"),
    (41, "Automatic serial number mismatch detection"),
    (42, "Automatic partial return reconciliation"),
    (43, "Automatic return date extension approval routing"),
    (44, "Automatic challan closure validation"),
    (45, "Automatic packing list generation"),
    (46, "Automatic rental and service challan linking"),
    (47, "Automatic material custody updates"),
    (48, "Automatic quality inspection task generation"),
    (49, "Automatic inspection checklist selection"),
    (50, "Automatic tolerance validation"),
    (51, "Automatic NCR generation"),
    (52, "Automatic reinspection tasks"),
    (53, "Automatic calibration expiry reminders"),
    (54, "Automatic warranty eligibility checking"),
    (55, "Automatic AMC and CMC coverage checking"),
    (56, "Automatic service SLA monitoring"),
    (57, "Automatic service escalation"),
    (58, "Automatic AMC renewal reminders"),
    (59, "Automatic service invoice drafts"),
    (60, "Automatic equipment reservation"),
    (61, "Automatic rental booking conflict prevention"),
    (62, "Automatic pre-dispatch and return inspection tasks"),
    (63, "Automatic rental period tracking"),
    (64, "Automatic recurring rental invoice drafts"),
    (65, "Automatic rental expiry reminders"),
    (66, "Automatic off-hire task generation"),
    (67, "Automatic damage charge draft calculations"),
    (68, "Automatic preventive maintenance scheduling"),
    (69, "Automatic running-hour-based maintenance triggers"),
    (70, "Automatic GST and accounting calculations"),
    (71, "Automatic outstanding payment reminders"),
    (72, "Automatic attendance, payroll and leave calculations"),
    (73, "Automatic employee onboarding and offboarding tasks"),
    (74, "Automatic insurance, license and compliance reminders"),
    (75, "Automatic daily/weekly/monthly management reports"),
]

AI = [
    (1, "AI document scanning"),
    (2, "Intelligent OCR data extraction"),
    (3, "Automatic document classification"),
    (4, "Customer purchase order extraction"),
    (5, "Supplier invoice extraction"),
    (6, "Supplier quotation extraction"),
    (7, "Delivery challan extraction"),
    (8, "Business card scanning"),
    (9, "Expense receipt extraction"),
    (10, "Tender document analysis"),
    (11, "Technical specification extraction"),
    (12, "Document-to-transaction draft conversion"),
    (13, "Intelligent document validation"),
    (14, "AI document summarization"),
    (15, "AI extraction confidence scoring"),
    (16, "Email inquiry understanding"),
    (17, "WhatsApp inquiry understanding"),
    (18, "Intelligent lead classification"),
    (19, "AI lead scoring"),
    (20, "Customer requirement extraction"),
    (21, "Customer segmentation"),
    (22, "Customer purchase pattern analysis"),
    (23, "Repeat order prediction"),
    (24, "Customer retention prediction"),
    (25, "Sales opportunity detection"),
    (26, "Historical pricing recommendations"),
    (27, "Quotation conversion prediction"),
    (28, "Intelligent follow-up message drafting"),
    (29, "Sales forecasting"),
    (30, "Customer credit risk prediction"),
    (31, "Similar product and design recognition"),
    (32, "Intelligent engineering drawing comparison"),
    (33, "Technical document understanding"),
    (34, "Approved alternative material recommendations"),
    (35, "Engineering change impact analysis"),
    (36, "Production delay prediction"),
    (37, "Production bottleneck detection"),
    (38, "Intelligent production scheduling"),
    (39, "Machine capacity optimization"),
    (40, "Manpower allocation recommendations"),
    (41, "Job work delay prediction"),
    (42, "Abnormal scrap and wastage detection"),
    (43, "Production cost forecasting"),
    (44, "Dynamic production replanning"),
    (45, "Cross-module manufacturing risk analysis"),
    (46, "Intelligent vendor ranking"),
    (47, "Supplier delivery risk prediction"),
    (48, "Abnormal purchase price detection"),
    (49, "Alternative vendor recommendations"),
    (50, "Intelligent purchase quantity recommendations"),
    (51, "Material shortage forecasting"),
    (52, "Inventory demand forecasting"),
    (53, "Intelligent reorder quantity recommendations"),
    (54, "Slow-moving stock prediction"),
    (55, "Dead stock risk prediction"),
    (56, "Abnormal stock movement detection"),
    (57, "Inventory allocation optimization"),
    (58, "Late material return prediction"),
    (59, "Vendor return risk analysis"),
    (60, "Intelligent material return prioritization"),
    (61, "Outward and return photo comparison"),
    (62, "Visual material damage detection"),
    (63, "Pending challan risk scoring"),
    (64, "Production impact prediction for delayed returns"),
    (65, "Intelligent challan follow-up drafting"),
    (66, "Computer vision defect detection"),
    (67, "Repeated defect pattern analysis"),
    (68, "Intelligent root cause recommendations"),
    (69, "AI CAPA draft generation"),
    (70, "Quality failure prediction"),
    (71, "Supplier quality risk prediction"),
    (72, "Automatic complaint classification"),
    (73, "Intelligent service priority scoring"),
    (74, "Intelligent engineer allocation"),
    (75, "Equipment troubleshooting using approved manuals"),
    (76, "Compatible spare part recommendations"),
    (77, "Voice-to-service notes"),
    (78, "Automatic service report drafting"),
    (79, "Repeat breakdown prediction"),
    (80, "Service scheduling optimization"),
    (81, "Intelligent AMC renewal opportunity prediction"),
    (82, "Intelligent equipment matching"),
    (83, "Equipment suitability scoring"),
    (84, "Intelligent rental pricing recommendations"),
    (85, "Rental demand forecasting"),
    (86, "Rental fleet utilization optimization"),
    (87, "Rental equipment condition analysis"),
    (88, "Rental equipment damage detection"),
    (89, "Rental extension prediction"),
    (90, "Intelligent replacement equipment recommendations"),
    (91, "Predictive equipment maintenance"),
    (92, "Equipment health scoring"),
    (93, "Equipment lifespan estimation"),
    (94, "IoT sensor data analysis"),
    (95, "Maintenance cost forecasting"),
    (96, "Intelligent bank reconciliation suggestions"),
    (97, "Cash flow forecasting"),
    (98, "Customer payment delay prediction"),
    (99, "Financial anomaly and fraud risk detection"),
    (100, "Business revenue and profitability forecasting"),
]

ENGINES = [
    (1, "Enterprise Business Brain"),
    (2, "Enterprise Knowledge Graph"),
    (3, "Agentic AI Engine"),
    (4, "Multi-agent Orchestration"),
    (5, "Context-aware Intelligence"),
    (6, "Multimodal AI Engine"),
    (7, "Semantic Search Engine"),
    (8, "Intelligent Autofill Engine"),
    (9, "AI Duplicate Detection"),
    (10, "Predictive Analytics Engine"),
    (11, "Recommendation Engine"),
    (12, "Anomaly Detection Engine"),
    (13, "Business Risk Radar"),
    (14, "Cross-module Impact Analysis"),
    (15, "Business Simulation Engine"),
    (16, "What-if Analysis Engine"),
    (17, "Process Mining Engine"),
    (18, "Adaptive Intelligence Engine"),
    (19, "Next-Best-Action Engine"),
    (20, "Intelligent Priority Engine"),
    (21, "AI Knowledge Retrieval Engine"),
    (22, "Visual Automation Studio"),
    (23, "Event-driven Automation Engine"),
    (24, "Controlled Feedback Learning"),
    (25, "AI Governance and Monitoring"),
]

WORKSPACES = [
    (1, "Executive Command Center", "/executive"),
    (2, "My Smart Workspace", "/workspace"),
    (3, "Smart Priority Center", "/priorities"),
    (4, "Central Approval Inbox", "/approvals"),
    (5, "Business Risk Radar", "/risk-radar"),
    (6, "Enterprise Intelligence Center", "/intelligence"),
    (7, "Visual Automation Studio", "/automations"),
    (8, "AI Document Intelligence Center", "/document-intelligence"),
    (9, "Business Simulation Lab", "/simulation"),
    (10, "Process Intelligence Center", "/process-intelligence"),
    (11, "Customer 360°", "/customers/[id]"),
    (12, "Vendor 360°", "/vendors/[id]"),
    (13, "Equipment 360°", "/equipment/[id]"),
    (14, "Order 360°", "/sales-orders/[id]"),
    (15, "Material 360°", "/products/[id]"),
    (16, "Manufacturing Digital Passport", "/production/passport"),
    (17, "Equipment Digital Twin", "/equipment/[id]/twin"),
    (18, "Challan Command Center", "/challans"),
    (19, "Production Planning Board", "/production"),
    (20, "Service Engineer Dispatch Board", "/services/field"),
    (21, "Rental Fleet Availability Center", "/rental-calendar"),
    (22, "Warehouse Operations Center", "/inventory"),
    (23, "Gate Security Workspace", "/gate"),
    (24, "Exception Management Center", "/exceptions"),
    (25, "Business Opportunity Center", "/pipeline"),
]

WORKFLOWS = [
    (1, "Lead → Inquiry → Quotation"),
    (2, "Quotation → Sales Order"),
    (3, "Sales Order → Manufacturing Order"),
    (4, "Sales Order → Service Work Order"),
    (5, "Sales Order → Rental Contract"),
    (6, "Approved BOM → Material Requirement"),
    (7, "Material Shortage → Purchase Requisition"),
    (8, "Purchase Requisition → RFQ"),
    (9, "Approved Vendor Quotation → Purchase Order"),
    (10, "Purchase Order → GRN"),
    (11, "GRN → Quality Inspection"),
    (12, "Material Requisition → Material Issue"),
    (13, "Material Request → Returnable Challan"),
    (14, "Challan → Gate Pass"),
    (15, "Job Work Outward → Job Work Inward"),
    (16, "Returnable Challan → Partial Return → Reconciliation"),
    (17, "Manufacturing Completion → Final QC"),
    (18, "Final QC Approval → Dispatch"),
    (19, "Dispatch → Invoice Draft"),
    (20, "Service Ticket → Service Work Order"),
    (21, "Service Work Order → Job Card"),
    (22, "Completed Job Card → Service Report"),
    (23, "Approved Service Report → Invoice Draft"),
    (24, "Rental Quotation → Rental Contract"),
    (25, "Rental Contract → Equipment Reservation"),
    (26, "Rental Reservation → Pre-dispatch Inspection"),
    (27, "Rental Dispatch → Rental Billing"),
    (28, "Rental Return → Inspection → Settlement"),
    (29, "Invoice → Payment Allocation"),
    (30, "Equipment Breakdown → Maintenance Work Order"),
]

SECURITY = [
    (1, "Role-based AI permissions"),
    (2, "Configurable AI autonomy levels"),
    (3, "Human approval checkpoints"),
    (4, "AI recommendation explanations"),
    (5, "AI source record references"),
    (6, "AI confidence indicators"),
    (7, "Expected business impact indicators"),
    (8, "Accept, edit and reject recommendations"),
    (9, "AI execution history"),
    (10, "AI audit logs"),
    (11, "AI usage monitoring"),
    (12, "AI cost monitoring"),
    (13, "AI performance monitoring"),
    (14, "Configurable AI model gateway"),
    (15, "Financial authorization enforcement"),
    (16, "Inventory and stock validation"),
    (17, "Engineering and quality approval enforcement"),
    (18, "Challan and rental validation enforcement"),
    (19, "Company data privacy protection"),
    (20, "AI automation pause and disable controls"),
]


def status_for(fid: str, default: str = "not_started") -> str:
    return OVERRIDES.get(fid, default)


def ai_default(n: int) -> str:
    # Predictive / vision / IoT largely need durable ML backends
    if n in {1, 2, 3, 12, 14, 15, 19, 28}:
        return status_for(f"AI{n:03d}", "simulation_implemented")
    return status_for(f"AI{n:03d}", "backend_required")


def write_registry(path: Path, title: str, rows: list[tuple[str, str, str, str]]):
    lines = [
        f"# {title}",
        "",
        "Generated for Phase 0 of the 350-feature master brief.",
        "",
        "**Architecture note:** Sumesh ERP is a live NestJS + Next.js + Prisma monorepo.",
        "Do not introduce a parallel IndexedDB mock ERP. Prefer live Nest APIs;",
        "label simulated AI predictions clearly.",
        "",
        "Status key: `existing_verified` · `frontend_implemented` · `simulation_implemented` · `in_progress` · `backend_required` · `not_started`",
        "",
        "| ID | Name | Status | Route / notes |",
        "|----|------|--------|---------------|",
    ]
    for fid, name, st, note in rows:
        lines.append(f"| {fid} | {name} | {st} | {note} |")
    lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {path.name} ({len(rows)} rows)")


def main():
    smart_rows = [
        (f"S{n:03d}", name, status_for(f"S{n:03d}"), "Shared UX / module surfaces")
        for n, name in SMART
    ]
    auto_rows = [
        (
            f"AU{n:03d}",
            name,
            status_for(f"AU{n:03d}", "backend_required" if n in {1, 72} else "not_started"),
            "/automations + module events",
        )
        for n, name in AUTO
    ]
    # Re-apply AU overrides properly
    auto_rows = [(fid, name, status_for(fid, st), note) for fid, name, st, note in auto_rows]

    ai_rows = [(f"AI{n:03d}", name, ai_default(n), "Contextual UI / assist; models backend") for n, name in AI]
    eng_rows = [
        (f"EN{n:03d}", name, status_for(f"EN{n:03d}", "not_started"), "Shared intelligence service layer")
        for n, name in ENGINES
    ]
    ws_rows = [
        (f"WS{n:03d}", name, status_for(f"WS{n:03d}", "not_started"), route)
        for n, name, route in WORKSPACES
    ]
    wf_rows = [
        (f"WF{n:03d}", name, status_for(f"WF{n:03d}", "not_started"), "List one-click / convert APIs")
        for n, name in WORKFLOWS
    ]
    sec_rows = [
        (f"SEC{n:03d}", name, status_for(f"SEC{n:03d}", "not_started"), "/settings/ai + permissions")
        for n, name in SECURITY
    ]

    write_registry(DOCS / "SMART_FEATURE_REGISTRY.md", "Smart Feature Registry (S001–S075)", smart_rows)
    write_registry(DOCS / "AUTOMATION_FEATURE_REGISTRY.md", "Automation Feature Registry (AU001–AU075)", auto_rows)
    write_registry(DOCS / "AI_FEATURE_REGISTRY.md", "AI Feature Registry (AI001–AI100)", ai_rows)
    write_registry(DOCS / "INTELLIGENCE_ENGINE_REGISTRY.md", "Intelligence Engine Registry (EN001–EN025)", eng_rows)
    write_registry(DOCS / "WORKSPACE_REGISTRY.md", "Workspace Registry (WS001–WS025)", ws_rows)
    write_registry(DOCS / "WORKFLOW_REGISTRY.md", "Workflow Registry (WF001–WF030)", wf_rows)
    write_registry(DOCS / "SECURITY_FEATURE_REGISTRY.md", "Security Feature Registry (SEC001–SEC020)", sec_rows)

    # Mapping + counts
    all_rows = smart_rows + auto_rows + ai_rows + eng_rows + ws_rows + wf_rows + sec_rows
    assert len(all_rows) == 350, len(all_rows)
    counts: dict[str, int] = {}
    for _, _, st, _ in all_rows:
        counts[st] = counts.get(st, 0) + 1

    mapping = [
        "# Feature → Module Mapping",
        "",
        f"Total registered entries: **{len(all_rows)}**",
        "",
        "## Status rollup",
        "",
        "| Status | Count |",
        "|--------|------:|",
    ]
    for k in sorted(counts):
        mapping.append(f"| {k} | {counts[k]} |")
    mapping += [
        "",
        "## Architecture decision",
        "",
        "- Keep live NestJS API + Prisma/Postgres + Next.js App Router.",
        "- Section 4 of the master brief (frontend-only mocks) is **adapted**: the repo already has a production-oriented backend.",
        "- Prefer extending live endpoints; simulate only predictions/OCR/vision and label them.",
        "- Do not create 350 independent modules; share components and services.",
        "",
        "## Module groups (catalog 001–123)",
        "",
        "Features map into existing catalog groups A–P (CRM, Manufacturing, Purchase, Stores,",
        "Challan/Logistics, Quality, Service, Rental, Finance, HR, Admin) plus Overview smart surfaces",
        "(`/intelligence`, `/workspace`, `/challans`, `/automations`, `/settings/ai`).",
        "",
        "See `docs/MODULE_REGISTRY.md` and `apps/web/src/lib/module-catalog.ts`.",
        "",
    ]
    (DOCS / "FEATURE_MODULE_MAPPING.md").write_text("\n".join(mapping), encoding="utf-8")
    print("Wrote FEATURE_MODULE_MAPPING.md")
    print("STATUS", counts)

    write_specifications(all_rows)
    write_traceability(all_rows)


def parent_module(fid: str) -> str:
    if fid.startswith("S"):
        return "Shared UX / forms / tables / search"
    if fid.startswith("AU"):
        return "Automation Studio + module events"
    if fid.startswith("AI"):
        return "Intelligence / assist / document IQ"
    if fid.startswith("EN"):
        return "Shared intelligence engines"
    if fid.startswith("WS"):
        return "Intelligent workspaces"
    if fid.startswith("WF"):
        return "Connected transaction conversions"
    if fid.startswith("SEC"):
        return "AI governance + RBAC"
    return "Cross-module"


def write_specifications(all_rows: list[tuple[str, str, str, str]]) -> None:
    """Compact but complete Phase-0 specs for all 350 IDs (brief §5 contract)."""
    lines = [
        "# Feature Implementation Specifications (350)",
        "",
        "Generated for Phase 0. Each entry satisfies the master-brief specification contract",
        "in compact form. Expand individual IDs during implementation batches.",
        "",
        "**Architecture:** Live NestJS + Next.js + Prisma. No parallel IndexedDB mock ERP.",
        "AI never invents GST/stock/money; never bypasses approvals.",
        "",
        "Status key: `existing_verified` · `frontend_implemented` · `simulation_implemented` ·",
        "`in_progress` · `backend_required` · `not_started`",
        "",
    ]
    for fid, name, st, note in all_rows:
        parent = parent_module(fid)
        sim = st in {"simulation_implemented", "backend_required", "not_started"}
        lines += [
            f"## {fid} — {name}",
            "",
            f"- **Business objective:** Reduce manual effort for “{name}” across Manufacturing, Service, Rental.",
            f"- **Parent ERP module:** {parent}",
            "- **Applicable departments:** Per module catalog A–P; permission-gated.",
            "- **User roles:** Roles holding the module’s view/create/edit/approve permissions.",
            f"- **UI location:** {note}",
            "- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).",
            "- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.",
            "- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.",
            "- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.",
            "- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.",
            "- **Expected output:** Updated or draft business record + audit + optional notification.",
            "- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.",
            "- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.",
            "- **Error / empty states:** Surface API errors; empty lists show guided empty state.",
            f"- **Frontend:** Routes/components under `apps/web` mapped by {note}.",
            "- **Mock / simulation:** "
            + (
                "Labeled simulation only — not production ML."
                if sim
                else "Live Nest operation preferred."
            ),
            f"- **Future backend API:** Documented in `API_CONTRACTS.md`; status `{st}`.",
            "- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.",
            "- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.",
            "- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.",
            f"- **Current status:** `{st}`",
            "",
        ]
    path = DOCS / "FEATURE_IMPLEMENTATION_SPECIFICATIONS.md"
    path.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {path.name} ({len(all_rows)} specs)")


def write_traceability(all_rows: list[tuple[str, str, str, str]]) -> None:
    lines = [
        "# Requirements Traceability (350)",
        "",
        "| Feature ID | Name | Parent | Route / notes | Status | Backend dependency |",
        "|------------|------|--------|---------------|--------|--------------------|",
    ]
    for fid, name, st, note in all_rows:
        dep = (
            "ML/OCR/workers"
            if st == "backend_required"
            else ("Partial / extend Nest" if st in {"not_started", "in_progress"} else "Live Nest or UI done")
        )
        lines.append(
            f"| {fid} | {name} | {parent_module(fid)} | {note} | {st} | {dep} |"
        )
    lines.append("")
    path = DOCS / "REQUIREMENTS_TRACEABILITY.md"
    path.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {path.name}")


if __name__ == "__main__":
    main()
