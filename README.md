# Sumesh Petroleum ERP + CRM

Enterprise operating system for **Sumesh Petroleum Pvt. Ltd., Vadodara** — Manufacturing, Rental, and Services on one PostgreSQL platform.

## Stack

| Layer | Tech |
|-------|------|
| Web | Next.js, TypeScript, Tailwind, Framer Motion |
| API | NestJS REST + JWT RBAC + audit logs |
| DB | PostgreSQL + Prisma |

## Modules complete

- **Auth / RBAC:** login, password reset OTP, 17 roles, module permissions, audit trail  
- **CRM:** customers, leads, pipeline Kanban, quotations (+ PDF), sales orders  
- **Manufacturing:** products, BOM, purchase PR/PO/GRN, inventory stock txns, production stages, QC  
- **Rental:** equipment, bookings (overlap blocked), calendar, agreements, billing calculator → GST invoice  
- **Services:** service requests, job cards, AMC  
- **Finance:** GST invoices (+ PDF), payments, expenses  
- **Reports:** sales / stock / rental / service / outstanding (+ Excel export)  
- **Notifications:** in-app; email/WhatsApp stay `SKIPPED` without provider credentials (never fake SENT)
- **AI Assistant (optional):** context-aware top-bar panel, NL search, form assist, document extract, AI settings/usage — never auto-creates POs, approves invoices, sends messages, or mutates finance
- **Smart UX:** ⌘/Ctrl+K global search, quick-create, workspace/tasks, approval inbox, notification centre, customer 360°, help centre, insights
- **Operations UX:** production operator screen, field engineer screen, visual rental calendar, barcode/QR resolve (view-only)
- **Automation:** allow-listed automation rules (reorder alerts, tasks/notifications) — no arbitrary code
- **HR:** employees, departments, leave requests, attendance (payroll deferred)
- **Logistics:** vehicles, drivers, transport trips (dispatch → delivered)
- **Projects & Contracts:** project master with milestones/tasks; commercial contracts
- **Documents:** central upload/list/delete repository + communication templates
- **Users & Settings:** user admin CRUD; company settings; AI settings
- **Vertical dashboards:** `/dashboards/manufacturing`, `/dashboards/rental`, `/dashboards/services`

## Run



```bash
cp .env.example .env

# Database
docker compose up -d
# or without Docker: npm run db:up  (keep that terminal open)

npm install
npm run db:generate && npm run db:migrate && npm run db:seed

npm run dev:api   # http://localhost:4000/api  · docs /api/docs
npm run dev:web   # http://localhost:3000
```

| User | Password |
|------|----------|
| admin@sumeshpetroleum.com | Admin@123 |
| rahul.sharma@sumeshpetroleum.com | Sales@123 |

## AI configuration

AI is off by default. Existing ERP features keep working without keys.

| Variable | Purpose |
|----------|---------|
| `AI_ENABLED` | `true` to allow LLM calls |
| `AI_API_KEY` | Provider secret (server-only; never exposed to the web app) |
| `AI_BASE_URL` | OpenAI-compatible API root (default `https://api.openai.com/v1`) |
| `AI_MODEL` | Chat model id (default `gpt-4o-mini`) |

With AI disabled, chat still answers common questions via permission-aware ERP tool queries; form assist falls back to safe templates.

Endpoints (JWT required): `GET /api/ai/status`, `POST /api/ai/chat`, `POST /api/ai/search`, `POST /api/ai/assist`, `POST /api/ai/documents`.

## Notes

- Rental equipment is never treated as consumable inventory.  
- Dashboard KPIs and vertical cards use live DB aggregates.  
- Quotation/invoice PDFs: `GET /api/quotations/:id/pdf`, `GET /api/finance/invoices/:id/pdf`  
- `AGENTS.md` — how the v2 system is built (document engine, masters, rules).
- `docs/PHASE0_AUDIT.md` — audit, plan and decisions. `docs/BUILD_REPORT.md` — what each phase delivered and how to test it.
- `docs/legacy/` — documents from before the v2 rebuild (history only).
