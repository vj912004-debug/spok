# Backend handover notes

The Nest API already implements core ERP CRUD, conversions, approvals, automation rules, and AI assist/search/document ingest.

## Still needed for production AI / integrations

- Durable OCR/RAG services (AI001–AI015)
- Predictive models (delay, demand, credit, maintenance)
- IndiaMART / WhatsApp / email capture webhooks
- Computer vision for QC/damage
- Visual automation graph persistence beyond rule table
- Dedicated challan custody schema (replace packingListJson)
- Gate pass / POD entities
- Job-card → invoice converter
- Idempotent conversion endpoints for remaining WF chains

## Contracts

See `API_CONTRACTS.md` and Nest controllers under `apps/api/src`.
