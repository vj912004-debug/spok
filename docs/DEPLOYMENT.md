# Deployment — Sumesh Petroleum ERP 360° AI

## Transformation upgrade notes

- Upgrade with `npm run db:deploy`. The transformation migration `20261222120000_portals_reconciliation_sync` adds the vendor portal link, bank statement lines and synchronisation records without dropping tables.
- Take a database backup before upgrading. A JSON export of the development database from before the transformation is in `backups/db-2026-12-22-before-transformation`.
- Vendor portal access requires a user linked to a vendor through `vendorId`.
- After upgrade, open Accounts → Balance sheet and review any ledger account mapping warnings with the accountant.
- Integration status is available at `/integrations`. External services remain disconnected until their credentials are configured.
- Migration details are in `docs/MIGRATION_PLAN.md`.


This guide takes the system from a fresh server to a running ERP, and then to a cut-over from ST-ERP.

## 1. What runs

| Part | What it is | Default port |
|---|---|---|
| PostgreSQL 16 | the one database for both companies | 5432 |
| API (`apps/api`) | NestJS, all business rules, PDFs, jobs, the Claude assistant | 4000 (`API_PORT`) |
| Web (`apps/web`) | Next.js. The browser calls `/api/*` on the web origin, and Next forwards that to the API (`API_PROXY_ORIGIN`) | 3000 |

Node.js 22 LTS is needed. Put one reverse proxy (nginx, Caddy) in front of the web app with HTTPS. The API does not need to be public when the browser only talks to the web origin.

## 2. Environment

Copy `.env.example` to `.env` at the repository root and fill it in. Each secret comes from the environment and is never committed. `.env` is in `.gitignore`.

| Variable | Needed | Notes |
|---|---|---|
| `DATABASE_URL` | yes | `postgresql://user:pass@host:5432/sumesh_erp?schema=public` |
| `NODE_ENV` | yes | `production`. The API then refuses to start without a real `JWT_SECRET`. |
| `JWT_SECRET` | yes | at least 32 random characters, e.g. `openssl rand -base64 48`. Changing it signs everyone out. |
| `JWT_EXPIRES_IN` | no | default `8h` |
| `API_PORT` | no | default 4000 |
| `CORS_ORIGIN` | yes | the public web address(es), comma separated, e.g. `https://erp.sumeshpetroleum.com` |
| `API_PROXY_ORIGIN` | for the web app | where Next forwards `/api`, e.g. `http://127.0.0.1:4000`. Set it **at build time and at run time** of the web app. |
| `NEXT_PUBLIC_API_URL` | no | leave empty so the browser uses the same origin |
| `UPLOAD_DIR` | yes | attachments and uploaded files. Use an absolute path and back it up (section 6). |
| `COMPANY_STATE` | no | the home state for the GST place-of-supply check (Gujarat) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | for e-mail | empty `SMTP_HOST` = sandbox: sends are recorded but nothing leaves the server |
| `WHATSAPP_API_URL`, `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | for WhatsApp | Meta WhatsApp Cloud API. Empty = sandbox. A first message outside the 24-hour customer window needs a Meta-approved template. |
| `EINVOICE_MODE` | yes | `sandbox` (default) or `gsp` |
| `EINVOICE_GSP_URL`, `EINVOICE_CLIENT_ID`, `EINVOICE_CLIENT_SECRET`, `EINVOICE_USERNAME`, `EINVOICE_PASSWORD`, `EINVOICE_GSTIN` | for live IRN / e-way bill | from your GSP. Adapt `EinvoiceGateway.gspCall` to your GSP's sign-in, and test on its sandbox first. |
| `INDIAMART_CRM_KEY`, `INDIAMART_API_URL` | for the IndiaMART lead pull | the key from IndiaMART Lead Manager → CRM API |
| `AI_ENABLED`, `ANTHROPIC_API_KEY` | for the assistant | the Claude key stays on the API server. With `AI_ENABLED=false` the rest of the ERP is unaffected. |
| `AI_MODEL`, `AI_EFFORT`, `AI_FALLBACKS` | no | defaults `claude-opus-5-5`, `medium`, `on` |
| `RENT_BILLING_JOB`, `SERVICE_REMINDER_JOB`, `DIGEST_JOB` | see section 5 | `on` (default) or `off` |
| `WEBHOOK_SECRET` | for lead webhooks | the lead webhooks refuse every call while it is empty |

## 3. First install

```bash
git clone <repo> sumesh-erp && cd sumesh-erp
npm ci
cp .env.example .env        # then edit it
set -a; . ./.env; set +a    # Prisma runs from packages/database and does not read the root .env itself
npm run db:deploy           # applies every Prisma migration (prisma migrate deploy; never db:migrate in production)
npm run db:seed             # roles, permissions, both companies, number series, FY, admin user, demo data
npm run build               # domain → database → api → web
```

For production, seed the roles, companies and number series but not the demo customers. If you did seed demo data, cancel or archive the demo records before go-live; do not delete them. **Change the admin password at first sign-in**, and remove or disable the demo users (`rahul.sharma@…`, `vikram.patel@…`, `portal@gptl.example.com`).

Start both processes under a supervisor (systemd or pm2), with the working directory at the repository root so `.env` is found:

```bash
# API
cd apps/api && node dist/main.js
# Web
cd apps/web && npx next start -p 3000 -H 127.0.0.1
```

A systemd unit for the API might look like this:

```ini
[Service]
WorkingDirectory=/srv/sumesh-erp/apps/api
EnvironmentFile=/srv/sumesh-erp/.env
ExecStart=/usr/bin/node dist/main.js
Restart=always
User=sumesh
```

`docker-compose.yml` starts only PostgreSQL for development. In production, use a managed PostgreSQL or a PostgreSQL service with its own backups.

### Reverse proxy (nginx)

```nginx
server {
  listen 443 ssl http2;
  server_name erp.sumeshpetroleum.com;
  # ssl_certificate … (Let's Encrypt)
  client_max_body_size 20m;              # uploads and imports
  location / { proxy_pass http://127.0.0.1:3000; proxy_set_header Host $host; proxy_set_header X-Forwarded-Proto https; }
}
```

Serve only over HTTPS: the session token sits in the browser, and the engineer phone screens are used on mobile networks.

## 4. Upgrades

```bash
git pull
npm ci
set -a; . ./.env; set +a
npm run db:deploy           # migrations only add; none drops a table or data
npm run build
# restart API, then web
```

Take a backup before each upgrade (section 6).

## 5. Background jobs

These jobs run inside the API process:

- **rent billing**: daily after 06:00 IST, raises due rent invoices
- **service and AMC reminders**: daily after 07:00 IST
- **daily digest**: after 07:30 IST

Each job remembers the day it last ran **in memory**. So:

- **One API instance** (the normal case here): leave the jobs on.
- **More than one API instance** behind a load balancer: leave the jobs on in exactly one instance. Set `RENT_BILLING_JOB=off SERVICE_REMINDER_JOB=off DIGEST_JOB=off` on every other instance. If they ran on several, the rent run would still not bill a period twice (it checks invoices already raised), but reminders and digests would be sent twice.
- After a restart, a job that already ran today runs again. The rent run is idempotent. The digest may be sent a second time that day.

## 6. Backups

These are the only stateful parts: the database and `UPLOAD_DIR`.

```bash
# nightly, kept 30 days; copy off the server
pg_dump --format=custom --no-owner "$DATABASE_URL" > /backup/sumesh_erp_$(date +%F).dump
tar czf /backup/uploads_$(date +%F).tgz -C "$UPLOAD_DIR" .
find /backup -mtime +30 -delete
```

To restore into an empty database:

```bash
pg_restore --no-owner --dbname "$DATABASE_URL" /backup/sumesh_erp_YYYY-MM-DD.dump
```

Then restart the API. Test a restore once a quarter on a spare machine.

## 7. Cut-over from ST-ERP (Settings → Data import)

Use a cut-over date at the start of a month, ideally 1 April.

1. **Masters.** On each master list (customers, vendors, items, machines, stores), download the Excel template, fill it, click **Import** and check the dry run first. Codes and GSTINs are what the later steps look things up by.
2. **Number series.** In **Settings → Number series**, set each series' next number to continue from ST-ERP for the current FY.
3. **Opening stock** (Settings → Data import → Opening stock): item code, store, quantity and rate as on the cut-over date. Serial-numbered items need one row per serial. Then post the matching opening journal (stock against capital) if your books need it.
4. **Outstanding receivables and payables**: one row for each unpaid invoice and bill, with the outstanding amount.
   - Each row becomes an approved opening bill (number `OB/<bill no.>`). It shows in ageing and party statements and can be settled by receipts and payments.
   - It posts Debtors/Creditors against Capital. It is **not** in GSTR-1/3B or sales figures, because that GST was already filed from ST-ERP.
5. **Open documents** (sales orders not yet delivered, POs not yet received, running rental agreements, live AMCs, open quotations, enquiries and leads): one row per line, grouped by the Reference column.
   - They come in as **drafts**. Check each one and submit it.
   - Running rental agreements and AMCs then follow their normal flow.
6. **Old records of this database** (the pre-v2 tables): click **Count**, then **Copy to archive**.
   - The records are copied as read-only archive documents (number prefix `L/`). They show on the customer and in search. Nothing is posted.
   - Running it again copies nothing twice.

Every import checks every row first. If any row is wrong, nothing is written. Imports are audited, and a document or bill imported once is refused the second time.

## 8. Checks after deploying

```bash
python3 scripts/smoke-v2.py https://erp.example.com/api    # end-to-end API test (creates test records — run on staging)
node scripts/ui-smoke.cjs https://erp.example.com            # opens every main screen and fails on page errors
```

The smoke test creates documents, so run it against staging, not the live company. `ui-smoke.cjs` only reads data. It needs Playwright (`npm i -D playwright && npx playwright install chromium`) and the seed admin login. Pass a staging login by editing the script, or run it before you change the admin password.

## 9. Performance notes

Measured on a copy of the demo database grown to 120,000 documents and 240,000 lines, one API process:

| Endpoint | Time |
|---|---|
| Document lists with search | 20–40 ms |
| Global search | ≈60 ms |
| Ageing | ≈100 ms |
| Dashboard insights | ≈350 ms |
| Dashboard alerts | ≈1.2 s (was 15 s before Phase 10) |
| Rent billing due list | ≈1.6 s (was 14 s), with 1,220 live rental dispatches |

The existing indexes on `Doc(companyId, docType, status)` and `(companyId, docType, docDate)` and on the party and machine columns were enough, so no new index was needed. If the rent due list grows slow with many hundreds of machines on hire, the next step is an index on `Doc ((data->>'rdcId'))` for rent invoices.
