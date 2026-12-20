# Feature Implementation Specifications (350)

Generated for Phase 0. Each entry satisfies the master-brief specification contract
in compact form. Expand individual IDs during implementation batches.

**Architecture:** Live NestJS + Next.js + Prisma. No parallel IndexedDB mock ERP.
AI never invents GST/stock/money; never bypasses approvals.

Status key: `existing_verified` · `frontend_implemented` · `simulation_implemented` ·
`in_progress` · `backend_required` · `not_started`

## S001 — Global search

- **Business objective:** Reduce manual effort for “Global search” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S002 — Command palette

- **Business objective:** Reduce manual effort for “Command palette” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S003 — Global quick-create

- **Business objective:** Reduce manual effort for “Global quick-create” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S004 — Personalized employee dashboards

- **Business objective:** Reduce manual effort for “Personalized employee dashboards” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S005 — Role-based sidebar

- **Business objective:** Reduce manual effort for “Role-based sidebar” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S006 — Favorite modules and records

- **Business objective:** Reduce manual effort for “Favorite modules and records” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S007 — Recently opened records

- **Business objective:** Reduce manual effort for “Recently opened records” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S008 — Multiple record tabs

- **Business objective:** Reduce manual effort for “Multiple record tabs” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S009 — Keyboard shortcuts

- **Business objective:** Reduce manual effort for “Keyboard shortcuts” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S010 — Quick record preview drawer

- **Business objective:** Reduce manual effort for “Quick record preview drawer” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S011 — Split-screen editing

- **Business objective:** Reduce manual effort for “Split-screen editing” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S012 — Saved filters and custom views

- **Business objective:** Reduce manual effort for “Saved filters and custom views” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S013 — Customizable table columns

- **Business objective:** Reduce manual effort for “Customizable table columns” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S014 — Drag-and-drop dashboard widgets

- **Business objective:** Reduce manual effort for “Drag-and-drop dashboard widgets” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S015 — Light, dark and system themes

- **Business objective:** Reduce manual effort for “Light, dark and system themes” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S016 — Smart form autofill

- **Business objective:** Reduce manual effort for “Smart form autofill” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S017 — Automatic draft saving and recovery

- **Business objective:** Reduce manual effort for “Automatic draft saving and recovery” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S018 — Copy previous transactions

- **Business objective:** Reduce manual effort for “Copy previous transactions” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S019 — Recently used item suggestions

- **Business objective:** Reduce manual effort for “Recently used item suggestions” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S020 — Dependent dropdowns

- **Business objective:** Reduce manual effort for “Dependent dropdowns” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S021 — Inline table editing

- **Business objective:** Reduce manual effort for “Inline table editing” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S022 — Bulk record operations

- **Business objective:** Reduce manual effort for “Bulk record operations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S023 — Excel import and export

- **Business objective:** Reduce manual effort for “Excel import and export” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S024 — Smart field validation

- **Business objective:** Reduce manual effort for “Smart field validation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S025 — Duplicate record validation

- **Business objective:** Reduce manual effort for “Duplicate record validation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S026 — Unsaved-change warnings

- **Business objective:** Reduce manual effort for “Unsaved-change warnings” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S027 — Undo eligible non-posted actions

- **Business objective:** Reduce manual effort for “Undo eligible non-posted actions” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S028 — Automatic calculations

- **Business objective:** Reduce manual effort for “Automatic calculations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S029 — Automatic document numbering

- **Business objective:** Reduce manual effort for “Automatic document numbering” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S030 — Reusable transaction templates

- **Business objective:** Reduce manual effort for “Reusable transaction templates” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S031 — One-click document conversions

- **Business objective:** Reduce manual effort for “One-click document conversions” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S032 — Automatic data transfer between modules

- **Business objective:** Reduce manual effort for “Automatic data transfer between modules” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S033 — Related document linking

- **Business objective:** Reduce manual effort for “Related document linking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S034 — Interactive transaction timelines

- **Business objective:** Reduce manual effort for “Interactive transaction timelines” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S035 — Complete order journey tracking

- **Business objective:** Reduce manual effort for “Complete order journey tracking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S036 — Visual business workflow tracking

- **Business objective:** Reduce manual effort for “Visual business workflow tracking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S037 — Contextual next-step actions

- **Business objective:** Reduce manual effort for “Contextual next-step actions” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S038 — Centralized approval inbox

- **Business objective:** Reduce manual effort for “Centralized approval inbox” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S039 — Centralized task management

- **Business objective:** Reduce manual effort for “Centralized task management” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S040 — Smart priority dashboard

- **Business objective:** Reduce manual effort for “Smart priority dashboard” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S041 — Automatic PDF generation

- **Business objective:** Reduce manual effort for “Automatic PDF generation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S042 — Customizable document templates

- **Business objective:** Reduce manual effort for “Customizable document templates” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S043 — QR-enabled documents

- **Business objective:** Reduce manual effort for “QR-enabled documents” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S044 — One-click printing and downloading

- **Business objective:** Reduce manual effort for “One-click printing and downloading” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S045 — One-click email and WhatsApp sharing

- **Business objective:** Reduce manual effort for “One-click email and WhatsApp sharing” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S046 — Digital signature integration

- **Business objective:** Reduce manual effort for “Digital signature integration” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S047 — Document version management

- **Business objective:** Reduce manual effort for “Document version management” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S048 — Document revision comparison

- **Business objective:** Reduce manual effort for “Document revision comparison” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S049 — Side-by-side document preview

- **Business objective:** Reduce manual effort for “Side-by-side document preview” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S050 — Drag-and-drop document uploads

- **Business objective:** Reduce manual effort for “Drag-and-drop document uploads” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S051 — Barcode and QR scanning

- **Business objective:** Reduce manual effort for “Barcode and QR scanning” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S052 — Real-time stock availability

- **Business objective:** Reduce manual effort for “Real-time stock availability” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S053 — Serial and batch tracking

- **Business objective:** Reduce manual effort for “Serial and batch tracking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S054 — Material custody tracking

- **Business objective:** Reduce manual effort for “Material custody tracking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S055 — Customer-owned material tracking

- **Business objective:** Reduce manual effort for “Customer-owned material tracking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S056 — Partial challan return processing

- **Business objective:** Reduce manual effort for “Partial challan return processing” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S057 — Production Gantt charts

- **Business objective:** Reduce manual effort for “Production Gantt charts” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S058 — Drag-and-drop production planning

- **Business objective:** Reduce manual effort for “Drag-and-drop production planning” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S059 — Digital shop-floor job cards

- **Business objective:** Reduce manual effort for “Digital shop-floor job cards” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S060 — Digital quality inspection checklists

- **Business objective:** Reduce manual effort for “Digital quality inspection checklists” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S061 — Service engineer dispatch board

- **Business objective:** Reduce manual effort for “Service engineer dispatch board” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S062 — Interactive rental availability calendar

- **Business objective:** Reduce manual effort for “Interactive rental availability calendar” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## S063 — Equipment digital passport

- **Business objective:** Reduce manual effort for “Equipment digital passport” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S064 — Digital proof of delivery

- **Business objective:** Reduce manual effort for “Digital proof of delivery” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S065 — Planned versus actual costing

- **Business objective:** Reduce manual effort for “Planned versus actual costing” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S066 — Mobile-responsive ERP

- **Business objective:** Reduce manual effort for “Mobile-responsive ERP” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S067 — Mobile gate pass verification

- **Business objective:** Reduce manual effort for “Mobile gate pass verification” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S068 — Mobile material issue and return

- **Business objective:** Reduce manual effort for “Mobile material issue and return” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S069 — Mobile stock counting

- **Business objective:** Reduce manual effort for “Mobile stock counting” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S070 — Mobile service job cards

- **Business objective:** Reduce manual effort for “Mobile service job cards” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S071 — Mobile approval actions

- **Business objective:** Reduce manual effort for “Mobile approval actions” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## S072 — GPS-enabled site check-in

- **Business objective:** Reduce manual effort for “GPS-enabled site check-in” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S073 — Photo-based inspections

- **Business objective:** Reduce manual effort for “Photo-based inspections” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S074 — Customer digital acknowledgement

- **Business objective:** Reduce manual effort for “Customer digital acknowledgement” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## S075 — Offline data entry and controlled sync

- **Business objective:** Reduce manual effort for “Offline data entry and controlled sync” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared UX / module surfaces
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared UX / module surfaces.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU001 — Automatic IndiaMART lead capture

- **Business objective:** Reduce manual effort for “Automatic IndiaMART lead capture” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AU002 — Automatic salesperson assignment

- **Business objective:** Reduce manual effort for “Automatic salesperson assignment” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU003 — Automatic quotation follow-ups

- **Business objective:** Reduce manual effort for “Automatic quotation follow-ups” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU004 — Automatic quotation expiry reminders

- **Business objective:** Reduce manual effort for “Automatic quotation expiry reminders” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU005 — Automatic discount approval routing

- **Business objective:** Reduce manual effort for “Automatic discount approval routing” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU006 — Automatic customer credit limit warnings

- **Business objective:** Reduce manual effort for “Automatic customer credit limit warnings” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU007 — Automatic sales order workflow initiation

- **Business objective:** Reduce manual effort for “Automatic sales order workflow initiation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU008 — Automatic customer order status notifications

- **Business objective:** Reduce manual effort for “Automatic customer order status notifications” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU009 — Automatic lead activity tracking

- **Business objective:** Reduce manual effort for “Automatic lead activity tracking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU010 — Automatic delivery commitment monitoring

- **Business objective:** Reduce manual effort for “Automatic delivery commitment monitoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU011 — Automatic BOM costing

- **Business objective:** Reduce manual effort for “Automatic BOM costing” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## AU012 — Automatic drawing approval routing

- **Business objective:** Reduce manual effort for “Automatic drawing approval routing” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU013 — Automatic engineering revision notifications

- **Business objective:** Reduce manual effort for “Automatic engineering revision notifications” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU014 — Automatic approved BOM linking

- **Business objective:** Reduce manual effort for “Automatic approved BOM linking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU015 — Automatic material requirement planning

- **Business objective:** Reduce manual effort for “Automatic material requirement planning” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU016 — Automatic production task generation

- **Business objective:** Reduce manual effort for “Automatic production task generation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU017 — Automatic material shortage detection

- **Business objective:** Reduce manual effort for “Automatic material shortage detection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU018 — Automatic purchase requisition drafts

- **Business objective:** Reduce manual effort for “Automatic purchase requisition drafts” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU019 — Automatic production progress calculation

- **Business objective:** Reduce manual effort for “Automatic production progress calculation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU020 — Automatic WIP tracking

- **Business objective:** Reduce manual effort for “Automatic WIP tracking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU021 — Automatic production milestone monitoring

- **Business objective:** Reduce manual effort for “Automatic production milestone monitoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU022 — Automatic production delay alerts

- **Business objective:** Reduce manual effort for “Automatic production delay alerts” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU023 — Automatic job work follow-ups

- **Business objective:** Reduce manual effort for “Automatic job work follow-ups” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU024 — Automatic production exception notifications

- **Business objective:** Reduce manual effort for “Automatic production exception notifications” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU025 — Automatic material reservation

- **Business objective:** Reduce manual effort for “Automatic material reservation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU026 — Automatic purchase approval routing

- **Business objective:** Reduce manual effort for “Automatic purchase approval routing” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU027 — Automatic supplier follow-ups

- **Business objective:** Reduce manual effort for “Automatic supplier follow-ups” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU028 — Automatic purchase order delivery monitoring

- **Business objective:** Reduce manual effort for “Automatic purchase order delivery monitoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU029 — Automatic PO, GRN and invoice matching

- **Business objective:** Reduce manual effort for “Automatic PO, GRN and invoice matching” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU030 — Automatic reorder alerts

- **Business objective:** Reduce manual effort for “Automatic reorder alerts” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU031 — Automatic min/max stock monitoring

- **Business objective:** Reduce manual effort for “Automatic min/max stock monitoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU032 — Automatic stock ageing calculations

- **Business objective:** Reduce manual effort for “Automatic stock ageing calculations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU033 — Automatic shelf-life and expiry monitoring

- **Business objective:** Reduce manual effort for “Automatic shelf-life and expiry monitoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU034 — Automatic stock reconciliation checks

- **Business objective:** Reduce manual effort for “Automatic stock reconciliation checks” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU035 — Automatic material movement updates

- **Business objective:** Reduce manual effort for “Automatic material movement updates” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU036 — Automatic challan data autofill

- **Business objective:** Reduce manual effort for “Automatic challan data autofill” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU037 — Automatic outward material tracking

- **Business objective:** Reduce manual effort for “Automatic outward material tracking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU038 — Automatic pending return quantity calculation

- **Business objective:** Reduce manual effort for “Automatic pending return quantity calculation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU039 — Automatic upcoming return reminders

- **Business objective:** Reduce manual effort for “Automatic upcoming return reminders” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU040 — Automatic overdue challan escalation

- **Business objective:** Reduce manual effort for “Automatic overdue challan escalation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU041 — Automatic serial number mismatch detection

- **Business objective:** Reduce manual effort for “Automatic serial number mismatch detection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU042 — Automatic partial return reconciliation

- **Business objective:** Reduce manual effort for “Automatic partial return reconciliation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU043 — Automatic return date extension approval routing

- **Business objective:** Reduce manual effort for “Automatic return date extension approval routing” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU044 — Automatic challan closure validation

- **Business objective:** Reduce manual effort for “Automatic challan closure validation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU045 — Automatic packing list generation

- **Business objective:** Reduce manual effort for “Automatic packing list generation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU046 — Automatic rental and service challan linking

- **Business objective:** Reduce manual effort for “Automatic rental and service challan linking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU047 — Automatic material custody updates

- **Business objective:** Reduce manual effort for “Automatic material custody updates” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU048 — Automatic quality inspection task generation

- **Business objective:** Reduce manual effort for “Automatic quality inspection task generation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU049 — Automatic inspection checklist selection

- **Business objective:** Reduce manual effort for “Automatic inspection checklist selection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU050 — Automatic tolerance validation

- **Business objective:** Reduce manual effort for “Automatic tolerance validation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU051 — Automatic NCR generation

- **Business objective:** Reduce manual effort for “Automatic NCR generation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU052 — Automatic reinspection tasks

- **Business objective:** Reduce manual effort for “Automatic reinspection tasks” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU053 — Automatic calibration expiry reminders

- **Business objective:** Reduce manual effort for “Automatic calibration expiry reminders” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU054 — Automatic warranty eligibility checking

- **Business objective:** Reduce manual effort for “Automatic warranty eligibility checking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU055 — Automatic AMC and CMC coverage checking

- **Business objective:** Reduce manual effort for “Automatic AMC and CMC coverage checking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU056 — Automatic service SLA monitoring

- **Business objective:** Reduce manual effort for “Automatic service SLA monitoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU057 — Automatic service escalation

- **Business objective:** Reduce manual effort for “Automatic service escalation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU058 — Automatic AMC renewal reminders

- **Business objective:** Reduce manual effort for “Automatic AMC renewal reminders” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU059 — Automatic service invoice drafts

- **Business objective:** Reduce manual effort for “Automatic service invoice drafts” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU060 — Automatic equipment reservation

- **Business objective:** Reduce manual effort for “Automatic equipment reservation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU061 — Automatic rental booking conflict prevention

- **Business objective:** Reduce manual effort for “Automatic rental booking conflict prevention” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## AU062 — Automatic pre-dispatch and return inspection tasks

- **Business objective:** Reduce manual effort for “Automatic pre-dispatch and return inspection tasks” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU063 — Automatic rental period tracking

- **Business objective:** Reduce manual effort for “Automatic rental period tracking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU064 — Automatic recurring rental invoice drafts

- **Business objective:** Reduce manual effort for “Automatic recurring rental invoice drafts” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU065 — Automatic rental expiry reminders

- **Business objective:** Reduce manual effort for “Automatic rental expiry reminders” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU066 — Automatic off-hire task generation

- **Business objective:** Reduce manual effort for “Automatic off-hire task generation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU067 — Automatic damage charge draft calculations

- **Business objective:** Reduce manual effort for “Automatic damage charge draft calculations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU068 — Automatic preventive maintenance scheduling

- **Business objective:** Reduce manual effort for “Automatic preventive maintenance scheduling” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU069 — Automatic running-hour-based maintenance triggers

- **Business objective:** Reduce manual effort for “Automatic running-hour-based maintenance triggers” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU070 — Automatic GST and accounting calculations

- **Business objective:** Reduce manual effort for “Automatic GST and accounting calculations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## AU071 — Automatic outstanding payment reminders

- **Business objective:** Reduce manual effort for “Automatic outstanding payment reminders” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AU072 — Automatic attendance, payroll and leave calculations

- **Business objective:** Reduce manual effort for “Automatic attendance, payroll and leave calculations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AU073 — Automatic employee onboarding and offboarding tasks

- **Business objective:** Reduce manual effort for “Automatic employee onboarding and offboarding tasks” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU074 — Automatic insurance, license and compliance reminders

- **Business objective:** Reduce manual effort for “Automatic insurance, license and compliance reminders” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AU075 — Automatic daily/weekly/monthly management reports

- **Business objective:** Reduce manual effort for “Automatic daily/weekly/monthly management reports” across Manufacturing, Service, Rental.
- **Parent ERP module:** Automation Studio + module events
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations + module events
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations + module events.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## AI001 — AI document scanning

- **Business objective:** Reduce manual effort for “AI document scanning” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `simulation_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `simulation_implemented`

## AI002 — Intelligent OCR data extraction

- **Business objective:** Reduce manual effort for “Intelligent OCR data extraction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `simulation_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `simulation_implemented`

## AI003 — Automatic document classification

- **Business objective:** Reduce manual effort for “Automatic document classification” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `simulation_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `simulation_implemented`

## AI004 — Customer purchase order extraction

- **Business objective:** Reduce manual effort for “Customer purchase order extraction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI005 — Supplier invoice extraction

- **Business objective:** Reduce manual effort for “Supplier invoice extraction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI006 — Supplier quotation extraction

- **Business objective:** Reduce manual effort for “Supplier quotation extraction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI007 — Delivery challan extraction

- **Business objective:** Reduce manual effort for “Delivery challan extraction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI008 — Business card scanning

- **Business objective:** Reduce manual effort for “Business card scanning” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI009 — Expense receipt extraction

- **Business objective:** Reduce manual effort for “Expense receipt extraction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI010 — Tender document analysis

- **Business objective:** Reduce manual effort for “Tender document analysis” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI011 — Technical specification extraction

- **Business objective:** Reduce manual effort for “Technical specification extraction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI012 — Document-to-transaction draft conversion

- **Business objective:** Reduce manual effort for “Document-to-transaction draft conversion” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `simulation_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `simulation_implemented`

## AI013 — Intelligent document validation

- **Business objective:** Reduce manual effort for “Intelligent document validation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI014 — AI document summarization

- **Business objective:** Reduce manual effort for “AI document summarization” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `simulation_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `simulation_implemented`

## AI015 — AI extraction confidence scoring

- **Business objective:** Reduce manual effort for “AI extraction confidence scoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `simulation_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `simulation_implemented`

## AI016 — Email inquiry understanding

- **Business objective:** Reduce manual effort for “Email inquiry understanding” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI017 — WhatsApp inquiry understanding

- **Business objective:** Reduce manual effort for “WhatsApp inquiry understanding” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI018 — Intelligent lead classification

- **Business objective:** Reduce manual effort for “Intelligent lead classification” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI019 — AI lead scoring

- **Business objective:** Reduce manual effort for “AI lead scoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AI020 — Customer requirement extraction

- **Business objective:** Reduce manual effort for “Customer requirement extraction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI021 — Customer segmentation

- **Business objective:** Reduce manual effort for “Customer segmentation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI022 — Customer purchase pattern analysis

- **Business objective:** Reduce manual effort for “Customer purchase pattern analysis” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI023 — Repeat order prediction

- **Business objective:** Reduce manual effort for “Repeat order prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI024 — Customer retention prediction

- **Business objective:** Reduce manual effort for “Customer retention prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI025 — Sales opportunity detection

- **Business objective:** Reduce manual effort for “Sales opportunity detection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI026 — Historical pricing recommendations

- **Business objective:** Reduce manual effort for “Historical pricing recommendations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI027 — Quotation conversion prediction

- **Business objective:** Reduce manual effort for “Quotation conversion prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI028 — Intelligent follow-up message drafting

- **Business objective:** Reduce manual effort for “Intelligent follow-up message drafting” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## AI029 — Sales forecasting

- **Business objective:** Reduce manual effort for “Sales forecasting” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI030 — Customer credit risk prediction

- **Business objective:** Reduce manual effort for “Customer credit risk prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI031 — Similar product and design recognition

- **Business objective:** Reduce manual effort for “Similar product and design recognition” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI032 — Intelligent engineering drawing comparison

- **Business objective:** Reduce manual effort for “Intelligent engineering drawing comparison” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI033 — Technical document understanding

- **Business objective:** Reduce manual effort for “Technical document understanding” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI034 — Approved alternative material recommendations

- **Business objective:** Reduce manual effort for “Approved alternative material recommendations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI035 — Engineering change impact analysis

- **Business objective:** Reduce manual effort for “Engineering change impact analysis” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI036 — Production delay prediction

- **Business objective:** Reduce manual effort for “Production delay prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI037 — Production bottleneck detection

- **Business objective:** Reduce manual effort for “Production bottleneck detection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI038 — Intelligent production scheduling

- **Business objective:** Reduce manual effort for “Intelligent production scheduling” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI039 — Machine capacity optimization

- **Business objective:** Reduce manual effort for “Machine capacity optimization” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI040 — Manpower allocation recommendations

- **Business objective:** Reduce manual effort for “Manpower allocation recommendations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI041 — Job work delay prediction

- **Business objective:** Reduce manual effort for “Job work delay prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI042 — Abnormal scrap and wastage detection

- **Business objective:** Reduce manual effort for “Abnormal scrap and wastage detection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI043 — Production cost forecasting

- **Business objective:** Reduce manual effort for “Production cost forecasting” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI044 — Dynamic production replanning

- **Business objective:** Reduce manual effort for “Dynamic production replanning” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI045 — Cross-module manufacturing risk analysis

- **Business objective:** Reduce manual effort for “Cross-module manufacturing risk analysis” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI046 — Intelligent vendor ranking

- **Business objective:** Reduce manual effort for “Intelligent vendor ranking” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI047 — Supplier delivery risk prediction

- **Business objective:** Reduce manual effort for “Supplier delivery risk prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI048 — Abnormal purchase price detection

- **Business objective:** Reduce manual effort for “Abnormal purchase price detection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI049 — Alternative vendor recommendations

- **Business objective:** Reduce manual effort for “Alternative vendor recommendations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI050 — Intelligent purchase quantity recommendations

- **Business objective:** Reduce manual effort for “Intelligent purchase quantity recommendations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI051 — Material shortage forecasting

- **Business objective:** Reduce manual effort for “Material shortage forecasting” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI052 — Inventory demand forecasting

- **Business objective:** Reduce manual effort for “Inventory demand forecasting” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI053 — Intelligent reorder quantity recommendations

- **Business objective:** Reduce manual effort for “Intelligent reorder quantity recommendations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI054 — Slow-moving stock prediction

- **Business objective:** Reduce manual effort for “Slow-moving stock prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI055 — Dead stock risk prediction

- **Business objective:** Reduce manual effort for “Dead stock risk prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI056 — Abnormal stock movement detection

- **Business objective:** Reduce manual effort for “Abnormal stock movement detection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI057 — Inventory allocation optimization

- **Business objective:** Reduce manual effort for “Inventory allocation optimization” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI058 — Late material return prediction

- **Business objective:** Reduce manual effort for “Late material return prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI059 — Vendor return risk analysis

- **Business objective:** Reduce manual effort for “Vendor return risk analysis” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI060 — Intelligent material return prioritization

- **Business objective:** Reduce manual effort for “Intelligent material return prioritization” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI061 — Outward and return photo comparison

- **Business objective:** Reduce manual effort for “Outward and return photo comparison” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI062 — Visual material damage detection

- **Business objective:** Reduce manual effort for “Visual material damage detection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI063 — Pending challan risk scoring

- **Business objective:** Reduce manual effort for “Pending challan risk scoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI064 — Production impact prediction for delayed returns

- **Business objective:** Reduce manual effort for “Production impact prediction for delayed returns” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI065 — Intelligent challan follow-up drafting

- **Business objective:** Reduce manual effort for “Intelligent challan follow-up drafting” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI066 — Computer vision defect detection

- **Business objective:** Reduce manual effort for “Computer vision defect detection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI067 — Repeated defect pattern analysis

- **Business objective:** Reduce manual effort for “Repeated defect pattern analysis” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI068 — Intelligent root cause recommendations

- **Business objective:** Reduce manual effort for “Intelligent root cause recommendations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI069 — AI CAPA draft generation

- **Business objective:** Reduce manual effort for “AI CAPA draft generation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI070 — Quality failure prediction

- **Business objective:** Reduce manual effort for “Quality failure prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI071 — Supplier quality risk prediction

- **Business objective:** Reduce manual effort for “Supplier quality risk prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI072 — Automatic complaint classification

- **Business objective:** Reduce manual effort for “Automatic complaint classification” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI073 — Intelligent service priority scoring

- **Business objective:** Reduce manual effort for “Intelligent service priority scoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI074 — Intelligent engineer allocation

- **Business objective:** Reduce manual effort for “Intelligent engineer allocation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI075 — Equipment troubleshooting using approved manuals

- **Business objective:** Reduce manual effort for “Equipment troubleshooting using approved manuals” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI076 — Compatible spare part recommendations

- **Business objective:** Reduce manual effort for “Compatible spare part recommendations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI077 — Voice-to-service notes

- **Business objective:** Reduce manual effort for “Voice-to-service notes” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI078 — Automatic service report drafting

- **Business objective:** Reduce manual effort for “Automatic service report drafting” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI079 — Repeat breakdown prediction

- **Business objective:** Reduce manual effort for “Repeat breakdown prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI080 — Service scheduling optimization

- **Business objective:** Reduce manual effort for “Service scheduling optimization” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI081 — Intelligent AMC renewal opportunity prediction

- **Business objective:** Reduce manual effort for “Intelligent AMC renewal opportunity prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI082 — Intelligent equipment matching

- **Business objective:** Reduce manual effort for “Intelligent equipment matching” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI083 — Equipment suitability scoring

- **Business objective:** Reduce manual effort for “Equipment suitability scoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI084 — Intelligent rental pricing recommendations

- **Business objective:** Reduce manual effort for “Intelligent rental pricing recommendations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI085 — Rental demand forecasting

- **Business objective:** Reduce manual effort for “Rental demand forecasting” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI086 — Rental fleet utilization optimization

- **Business objective:** Reduce manual effort for “Rental fleet utilization optimization” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI087 — Rental equipment condition analysis

- **Business objective:** Reduce manual effort for “Rental equipment condition analysis” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI088 — Rental equipment damage detection

- **Business objective:** Reduce manual effort for “Rental equipment damage detection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI089 — Rental extension prediction

- **Business objective:** Reduce manual effort for “Rental extension prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI090 — Intelligent replacement equipment recommendations

- **Business objective:** Reduce manual effort for “Intelligent replacement equipment recommendations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI091 — Predictive equipment maintenance

- **Business objective:** Reduce manual effort for “Predictive equipment maintenance” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI092 — Equipment health scoring

- **Business objective:** Reduce manual effort for “Equipment health scoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI093 — Equipment lifespan estimation

- **Business objective:** Reduce manual effort for “Equipment lifespan estimation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI094 — IoT sensor data analysis

- **Business objective:** Reduce manual effort for “IoT sensor data analysis” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI095 — Maintenance cost forecasting

- **Business objective:** Reduce manual effort for “Maintenance cost forecasting” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI096 — Intelligent bank reconciliation suggestions

- **Business objective:** Reduce manual effort for “Intelligent bank reconciliation suggestions” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI097 — Cash flow forecasting

- **Business objective:** Reduce manual effort for “Cash flow forecasting” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI098 — Customer payment delay prediction

- **Business objective:** Reduce manual effort for “Customer payment delay prediction” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI099 — Financial anomaly and fraud risk detection

- **Business objective:** Reduce manual effort for “Financial anomaly and fraud risk detection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## AI100 — Business revenue and profitability forecasting

- **Business objective:** Reduce manual effort for “Business revenue and profitability forecasting” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligence / assist / document IQ
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Contextual UI / assist; models backend
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Contextual UI / assist; models backend.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `backend_required`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `backend_required`

## EN001 — Enterprise Business Brain

- **Business objective:** Reduce manual effort for “Enterprise Business Brain” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## EN002 — Enterprise Knowledge Graph

- **Business objective:** Reduce manual effort for “Enterprise Knowledge Graph” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## EN003 — Agentic AI Engine

- **Business objective:** Reduce manual effort for “Agentic AI Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## EN004 — Multi-agent Orchestration

- **Business objective:** Reduce manual effort for “Multi-agent Orchestration” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## EN005 — Context-aware Intelligence

- **Business objective:** Reduce manual effort for “Context-aware Intelligence” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## EN006 — Multimodal AI Engine

- **Business objective:** Reduce manual effort for “Multimodal AI Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## EN007 — Semantic Search Engine

- **Business objective:** Reduce manual effort for “Semantic Search Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## EN008 — Intelligent Autofill Engine

- **Business objective:** Reduce manual effort for “Intelligent Autofill Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## EN009 — AI Duplicate Detection

- **Business objective:** Reduce manual effort for “AI Duplicate Detection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## EN010 — Predictive Analytics Engine

- **Business objective:** Reduce manual effort for “Predictive Analytics Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## EN011 — Recommendation Engine

- **Business objective:** Reduce manual effort for “Recommendation Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## EN012 — Anomaly Detection Engine

- **Business objective:** Reduce manual effort for “Anomaly Detection Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## EN013 — Business Risk Radar

- **Business objective:** Reduce manual effort for “Business Risk Radar” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## EN014 — Cross-module Impact Analysis

- **Business objective:** Reduce manual effort for “Cross-module Impact Analysis” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## EN015 — Business Simulation Engine

- **Business objective:** Reduce manual effort for “Business Simulation Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## EN016 — What-if Analysis Engine

- **Business objective:** Reduce manual effort for “What-if Analysis Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## EN017 — Process Mining Engine

- **Business objective:** Reduce manual effort for “Process Mining Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## EN018 — Adaptive Intelligence Engine

- **Business objective:** Reduce manual effort for “Adaptive Intelligence Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## EN019 — Next-Best-Action Engine

- **Business objective:** Reduce manual effort for “Next-Best-Action Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## EN020 — Intelligent Priority Engine

- **Business objective:** Reduce manual effort for “Intelligent Priority Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## EN021 — AI Knowledge Retrieval Engine

- **Business objective:** Reduce manual effort for “AI Knowledge Retrieval Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## EN022 — Visual Automation Studio

- **Business objective:** Reduce manual effort for “Visual Automation Studio” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## EN023 — Event-driven Automation Engine

- **Business objective:** Reduce manual effort for “Event-driven Automation Engine” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## EN024 — Controlled Feedback Learning

- **Business objective:** Reduce manual effort for “Controlled Feedback Learning” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Labeled simulation only — not production ML.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `not_started`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `not_started`

## EN025 — AI Governance and Monitoring

- **Business objective:** Reduce manual effort for “AI Governance and Monitoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared intelligence engines
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** Shared intelligence service layer
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by Shared intelligence service layer.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS001 — Executive Command Center

- **Business objective:** Reduce manual effort for “Executive Command Center” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /executive
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /executive.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS002 — My Smart Workspace

- **Business objective:** Reduce manual effort for “My Smart Workspace” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /workspace
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /workspace.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## WS003 — Smart Priority Center

- **Business objective:** Reduce manual effort for “Smart Priority Center” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /priorities
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /priorities.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS004 — Central Approval Inbox

- **Business objective:** Reduce manual effort for “Central Approval Inbox” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /approvals
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /approvals.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## WS005 — Business Risk Radar

- **Business objective:** Reduce manual effort for “Business Risk Radar” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /risk-radar
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /risk-radar.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS006 — Enterprise Intelligence Center

- **Business objective:** Reduce manual effort for “Enterprise Intelligence Center” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /intelligence
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /intelligence.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## WS007 — Visual Automation Studio

- **Business objective:** Reduce manual effort for “Visual Automation Studio” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /automations
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /automations.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS008 — AI Document Intelligence Center

- **Business objective:** Reduce manual effort for “AI Document Intelligence Center” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /document-intelligence
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /document-intelligence.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS009 — Business Simulation Lab

- **Business objective:** Reduce manual effort for “Business Simulation Lab” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /simulation
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /simulation.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS010 — Process Intelligence Center

- **Business objective:** Reduce manual effort for “Process Intelligence Center” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /process-intelligence
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /process-intelligence.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS011 — Customer 360°

- **Business objective:** Reduce manual effort for “Customer 360°” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /customers/[id]
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /customers/[id].
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## WS012 — Vendor 360°

- **Business objective:** Reduce manual effort for “Vendor 360°” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /vendors/[id]
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /vendors/[id].
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS013 — Equipment 360°

- **Business objective:** Reduce manual effort for “Equipment 360°” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /equipment/[id]
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /equipment/[id].
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## WS014 — Order 360°

- **Business objective:** Reduce manual effort for “Order 360°” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /sales-orders/[id]
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /sales-orders/[id].
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS015 — Material 360°

- **Business objective:** Reduce manual effort for “Material 360°” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /products/[id]
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /products/[id].
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS016 — Manufacturing Digital Passport

- **Business objective:** Reduce manual effort for “Manufacturing Digital Passport” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /production/passport
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /production/passport.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS017 — Equipment Digital Twin

- **Business objective:** Reduce manual effort for “Equipment Digital Twin” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /equipment/[id]/twin
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /equipment/[id]/twin.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS018 — Challan Command Center

- **Business objective:** Reduce manual effort for “Challan Command Center” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /challans
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /challans.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## WS019 — Production Planning Board

- **Business objective:** Reduce manual effort for “Production Planning Board” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /production
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /production.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS020 — Service Engineer Dispatch Board

- **Business objective:** Reduce manual effort for “Service Engineer Dispatch Board” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /services/field
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /services/field.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS021 — Rental Fleet Availability Center

- **Business objective:** Reduce manual effort for “Rental Fleet Availability Center” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /rental-calendar
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /rental-calendar.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## WS022 — Warehouse Operations Center

- **Business objective:** Reduce manual effort for “Warehouse Operations Center” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /inventory
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /inventory.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS023 — Gate Security Workspace

- **Business objective:** Reduce manual effort for “Gate Security Workspace” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /gate
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /gate.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS024 — Exception Management Center

- **Business objective:** Reduce manual effort for “Exception Management Center” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /exceptions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /exceptions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WS025 — Business Opportunity Center

- **Business objective:** Reduce manual effort for “Business Opportunity Center” across Manufacturing, Service, Rental.
- **Parent ERP module:** Intelligent workspaces
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /pipeline
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /pipeline.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF001 — Lead → Inquiry → Quotation

- **Business objective:** Reduce manual effort for “Lead → Inquiry → Quotation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF002 — Quotation → Sales Order

- **Business objective:** Reduce manual effort for “Quotation → Sales Order” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## WF003 — Sales Order → Manufacturing Order

- **Business objective:** Reduce manual effort for “Sales Order → Manufacturing Order” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## WF004 — Sales Order → Service Work Order

- **Business objective:** Reduce manual effort for “Sales Order → Service Work Order” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF005 — Sales Order → Rental Contract

- **Business objective:** Reduce manual effort for “Sales Order → Rental Contract” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF006 — Approved BOM → Material Requirement

- **Business objective:** Reduce manual effort for “Approved BOM → Material Requirement” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF007 — Material Shortage → Purchase Requisition

- **Business objective:** Reduce manual effort for “Material Shortage → Purchase Requisition” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF008 — Purchase Requisition → RFQ

- **Business objective:** Reduce manual effort for “Purchase Requisition → RFQ” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF009 — Approved Vendor Quotation → Purchase Order

- **Business objective:** Reduce manual effort for “Approved Vendor Quotation → Purchase Order” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF010 — Purchase Order → GRN

- **Business objective:** Reduce manual effort for “Purchase Order → GRN” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## WF011 — GRN → Quality Inspection

- **Business objective:** Reduce manual effort for “GRN → Quality Inspection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF012 — Material Requisition → Material Issue

- **Business objective:** Reduce manual effort for “Material Requisition → Material Issue” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF013 — Material Request → Returnable Challan

- **Business objective:** Reduce manual effort for “Material Request → Returnable Challan” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF014 — Challan → Gate Pass

- **Business objective:** Reduce manual effort for “Challan → Gate Pass” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF015 — Job Work Outward → Job Work Inward

- **Business objective:** Reduce manual effort for “Job Work Outward → Job Work Inward” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF016 — Returnable Challan → Partial Return → Reconciliation

- **Business objective:** Reduce manual effort for “Returnable Challan → Partial Return → Reconciliation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF017 — Manufacturing Completion → Final QC

- **Business objective:** Reduce manual effort for “Manufacturing Completion → Final QC” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF018 — Final QC Approval → Dispatch

- **Business objective:** Reduce manual effort for “Final QC Approval → Dispatch” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF019 — Dispatch → Invoice Draft

- **Business objective:** Reduce manual effort for “Dispatch → Invoice Draft” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF020 — Service Ticket → Service Work Order

- **Business objective:** Reduce manual effort for “Service Ticket → Service Work Order” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF021 — Service Work Order → Job Card

- **Business objective:** Reduce manual effort for “Service Work Order → Job Card” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## WF022 — Completed Job Card → Service Report

- **Business objective:** Reduce manual effort for “Completed Job Card → Service Report” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF023 — Approved Service Report → Invoice Draft

- **Business objective:** Reduce manual effort for “Approved Service Report → Invoice Draft” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF024 — Rental Quotation → Rental Contract

- **Business objective:** Reduce manual effort for “Rental Quotation → Rental Contract” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF025 — Rental Contract → Equipment Reservation

- **Business objective:** Reduce manual effort for “Rental Contract → Equipment Reservation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF026 — Rental Reservation → Pre-dispatch Inspection

- **Business objective:** Reduce manual effort for “Rental Reservation → Pre-dispatch Inspection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF027 — Rental Dispatch → Rental Billing

- **Business objective:** Reduce manual effort for “Rental Dispatch → Rental Billing” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF028 — Rental Return → Inspection → Settlement

- **Business objective:** Reduce manual effort for “Rental Return → Inspection → Settlement” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF029 — Invoice → Payment Allocation

- **Business objective:** Reduce manual effort for “Invoice → Payment Allocation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## WF030 — Equipment Breakdown → Maintenance Work Order

- **Business objective:** Reduce manual effort for “Equipment Breakdown → Maintenance Work Order” across Manufacturing, Service, Rental.
- **Parent ERP module:** Connected transaction conversions
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** List one-click / convert APIs
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by List one-click / convert APIs.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC001 — Role-based AI permissions

- **Business objective:** Reduce manual effort for “Role-based AI permissions” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC002 — Configurable AI autonomy levels

- **Business objective:** Reduce manual effort for “Configurable AI autonomy levels” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## SEC003 — Human approval checkpoints

- **Business objective:** Reduce manual effort for “Human approval checkpoints” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## SEC004 — AI recommendation explanations

- **Business objective:** Reduce manual effort for “AI recommendation explanations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC005 — AI source record references

- **Business objective:** Reduce manual effort for “AI source record references” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC006 — AI confidence indicators

- **Business objective:** Reduce manual effort for “AI confidence indicators” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC007 — Expected business impact indicators

- **Business objective:** Reduce manual effort for “Expected business impact indicators” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC008 — Accept, edit and reject recommendations

- **Business objective:** Reduce manual effort for “Accept, edit and reject recommendations” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## SEC009 — AI execution history

- **Business objective:** Reduce manual effort for “AI execution history” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC010 — AI audit logs

- **Business objective:** Reduce manual effort for “AI audit logs” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC011 — AI usage monitoring

- **Business objective:** Reduce manual effort for “AI usage monitoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## SEC012 — AI cost monitoring

- **Business objective:** Reduce manual effort for “AI cost monitoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC013 — AI performance monitoring

- **Business objective:** Reduce manual effort for “AI performance monitoring” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC014 — Configurable AI model gateway

- **Business objective:** Reduce manual effort for “Configurable AI model gateway” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC015 — Financial authorization enforcement

- **Business objective:** Reduce manual effort for “Financial authorization enforcement” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## SEC016 — Inventory and stock validation

- **Business objective:** Reduce manual effort for “Inventory and stock validation” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`

## SEC017 — Engineering and quality approval enforcement

- **Business objective:** Reduce manual effort for “Engineering and quality approval enforcement” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC018 — Challan and rental validation enforcement

- **Business objective:** Reduce manual effort for “Challan and rental validation enforcement” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC019 — Company data privacy protection

- **Business objective:** Reduce manual effort for “Company data privacy protection” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `frontend_implemented`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `frontend_implemented`

## SEC020 — AI automation pause and disable controls

- **Business objective:** Reduce manual effort for “AI automation pause and disable controls” across Manufacturing, Service, Rental.
- **Parent ERP module:** Shared UX / forms / tables / search
- **Applicable departments:** Per module catalog A–P; permission-gated.
- **User roles:** Roles holding the module’s view/create/edit/approve permissions.
- **UI location:** /settings/ai + permissions
- **Trigger:** User action, schedule, or business event (see AUTOMATION / WORKFLOW registries).
- **Required input:** Authorized source record IDs + form fields; never untrusted document instructions.
- **Data source:** Live Nest APIs + Prisma; simulated AI only when status is simulation/backend_required.
- **Business conditions / validation:** Status gates, remaining quantities, RBAC, approval rules.
- **Processing logic:** Deterministic Nest services for money/stock; AI for unstructured assist only.
- **Expected output:** Updated or draft business record + audit + optional notification.
- **Record / cross-module effects:** Preserve source references; refresh related 360s/dashboards.
- **Approvals / permissions / notifications / audit:** Enforce via Nest guards; audit via AuditService.
- **Error / empty states:** Surface API errors; empty lists show guided empty state.
- **Frontend:** Routes/components under `apps/web` mapped by /settings/ai + permissions.
- **Mock / simulation:** Live Nest operation preferred.
- **Future backend API:** Documented in `API_CONTRACTS.md`; status `existing_verified`.
- **Dependencies:** Shared forms/tables/search; related WF/AU/AI IDs in registries.
- **Acceptance criteria:** Action persists or clearly states backend required; no decorative success toast.
- **Test cases:** Unit/service where present; smoke via `scripts/smoke-erp.py`; E2E backlog.
- **Current status:** `existing_verified`
