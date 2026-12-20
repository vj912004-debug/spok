# AGENTS.md — Sumesh Petroleum ERP

## Product

Industrial ERP/CRM for Manufacturing, Service, and Rental. Monorepo: `apps/web` (Next.js), `apps/api` (NestJS), `packages/database` (Prisma/Postgres).

## Rules for agents

1. **Do not rebuild** working modules. Extend existing routes, forms, and APIs.
2. Preserve the 123-module catalog and permissions model.
3. AI assists only: never invent GST, stock, or money; never bypass approvals.
4. Prefer live Nest endpoints over parallel mock backends (no IndexedDB mock ERP).
5. Track all **350** smart-brief IDs in `docs/*_REGISTRY.md` + `FEATURE_MODULE_MAPPING.md`.
6. After UI changes affecting icons/layout, avoid global `svg { height: auto }` (breaks Lucide).
7. Login for local QA: `admin@sumeshpetroleum.com` / `Admin@123` (dev only). Sales: `rahul.sharma@sumeshpetroleum.com` / `Sales@123`. Customer portal: `portal@gptl.example.com` / `Portal@123` (after seed).
8. Follow `.cursor/rules/*.mdc` and `docs/MASTER_REQUIREMENTS.md`.

## Key smart surfaces

| Surface | Path |
|---------|------|
| Command palette | ⌘K |
| Quick create | Topbar + |
| Executive | `/executive` |
| Workspace | `/workspace` |
| Priorities | `/priorities` |
| Approvals | `/approvals` |
| Automations | `/automations` |
| Intelligence | `/intelligence` |
| Risk radar | `/risk-radar` |
| Doc intelligence | `/document-intelligence` |
| Gate | `/gate` |
| Exceptions | `/exceptions` |
| Challans | `/challans` |
| AI settings | `/settings/ai` |
| Insights | `/insights` |

## Conversion APIs already live

- `POST /leads/:id/convert` · `POST /leads/:id/convert-quotation`
- `POST /quotations/:id/send|approve|reject|convert|revise`
- SO → MO / invoice / challan / service / rental
- PR → RFQ / PO; vendor quote → PO; PO → GRN → QC
- MO shortages → PR; MO → issue materials; MO → final QC → dispatch
- Ticket → work order / job card → report / service invoice
- Rental quote → contract → reserve → pre-dispatch; rental → challan / bill / settle
- Job work outward / inward (dispatch)
- Invoice → payment allocation

## Regen registries

```bash
python3 scripts/generate-feature-registries.py
python3 scripts/smoke-erp.py http://127.0.0.1:4000/api
```
