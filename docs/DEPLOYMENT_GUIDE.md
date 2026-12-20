# Deployment Guide

**Updated:** 2026-12-12  

---

## Local development

```bash
cp .env.example .env
# Also configure apps/api/.env, apps/web/.env.local, packages/database/.env as needed

docker compose up -d
# or: npm run db:up   # keep process alive

npm install
npm run db:generate
npm run db:migrate
npm run db:seed

npm run dev:api   # http://localhost:4000/api  · Swagger /api/docs
npm run dev:web   # http://localhost:3000
```

### Demo users (development seed only)

| User | Password |
|------|----------|
| admin@sumeshpetroleum.com | Admin@123 |
| rahul.sharma@sumeshpetroleum.com | Sales@123 |

Change all passwords before any shared or production deploy.

---

## Environment variables

See `.env.example` for:

- `DATABASE_URL`
- `JWT_SECRET`, `JWT_EXPIRES_IN`
- `CORS_ORIGIN`, `NEXT_PUBLIC_API_URL`
- SMTP / WhatsApp (optional)
- `UPLOAD_DIR`
- `AI_ENABLED`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`

Never commit real secrets. Never expose `AI_API_KEY` to the web bundle.

---

## Production checklist (minimum)

1. Strong unique `JWT_SECRET`  
2. Managed PostgreSQL with automated backups + restore test  
3. HTTPS termination  
4. Restrict CORS to real origins  
5. Rotate seed passwords; disable demo accounts  
6. Object storage for uploads (replace local disk)  
7. Enable 2FA for Admin/Accounts/Director  
8. Configure SMTP; keep WhatsApp/AI off until credentials verified  
9. E-invoice/e-way only after GSP sandbox verification  
10. Process manager / container orchestration for `api` + `web`  
11. Log aggregation; no secrets in logs  
12. Rate limiting and lockout confirmed  
13. Run migrations with backup taken first  
14. Smoke-test critical workflows (lead→quote→SO, rental book, GRN, invoice)

---

## Backups

- Nightly logical dump (`pg_dump`) + retain policy  
- Test restore to staging quarterly  
- Document RPO/RTO with company IT  

Backup status UI is still a product gap (`MODULE_CHECKLIST` M01).

---

## Rollback

1. Restore DB from pre-migrate backup if migration fails  
2. Redeploy previous API/web images  
3. Do not “fix” destructive schema changes without approval  
