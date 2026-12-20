# Security Feature Registry (SEC001–SEC020)

Generated for Phase 0 of the 350-feature master brief.

**Architecture note:** Sumesh ERP is a live NestJS + Next.js + Prisma monorepo.
Do not introduce a parallel IndexedDB mock ERP. Prefer live Nest APIs;
label simulated AI predictions clearly.

Status key: `existing_verified` · `frontend_implemented` · `simulation_implemented` · `in_progress` · `backend_required` · `not_started`

| ID | Name | Status | Route / notes |
|----|------|--------|---------------|
| SEC001 | Role-based AI permissions | frontend_implemented | /settings/ai + permissions |
| SEC002 | Configurable AI autonomy levels | existing_verified | /settings/ai + permissions |
| SEC003 | Human approval checkpoints | existing_verified | /settings/ai + permissions |
| SEC004 | AI recommendation explanations | frontend_implemented | /settings/ai + permissions |
| SEC005 | AI source record references | frontend_implemented | /settings/ai + permissions |
| SEC006 | AI confidence indicators | frontend_implemented | /settings/ai + permissions |
| SEC007 | Expected business impact indicators | frontend_implemented | /settings/ai + permissions |
| SEC008 | Accept, edit and reject recommendations | existing_verified | /settings/ai + permissions |
| SEC009 | AI execution history | frontend_implemented | /settings/ai + permissions |
| SEC010 | AI audit logs | frontend_implemented | /settings/ai + permissions |
| SEC011 | AI usage monitoring | existing_verified | /settings/ai + permissions |
| SEC012 | AI cost monitoring | frontend_implemented | /settings/ai + permissions |
| SEC013 | AI performance monitoring | frontend_implemented | /settings/ai + permissions |
| SEC014 | Configurable AI model gateway | frontend_implemented | /settings/ai + permissions |
| SEC015 | Financial authorization enforcement | existing_verified | /settings/ai + permissions |
| SEC016 | Inventory and stock validation | existing_verified | /settings/ai + permissions |
| SEC017 | Engineering and quality approval enforcement | frontend_implemented | /settings/ai + permissions |
| SEC018 | Challan and rental validation enforcement | frontend_implemented | /settings/ai + permissions |
| SEC019 | Company data privacy protection | frontend_implemented | /settings/ai + permissions |
| SEC020 | AI automation pause and disable controls | existing_verified | /settings/ai + permissions |
