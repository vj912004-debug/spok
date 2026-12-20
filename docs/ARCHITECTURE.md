# Sumesh Petroleum ERP – Architecture & Phase Plan

## Business verticals

| Vertical | Scope |
|----------|--------|
| Manufacturing | Products, BOM, production, QC, costing |
| Rental | Equipment register, agreements, dispatch/return, billing |
| Services | Job cards, engineers, AMC, field reports |

Shared masters: customers, vendors, inventory, finance, HR, documents, notifications.

## Technical architecture

```
┌─────────────────┐     REST/JWT      ┌──────────────────┐
│  apps/web       │ ───────────────►  │  apps/api        │
│  Next.js + TW   │                   │  NestJS          │
└─────────────────┘                   └────────┬─────────┘
                                               │ Prisma
                                      ┌────────▼─────────┐
                                      │  PostgreSQL      │
                                      │  packages/database│
                                      └──────────────────┘
```

- **Frontend:** Next.js App Router, TypeScript, Tailwind, Framer Motion, navy/white ERP shell.
- **Backend:** NestJS modules per domain; global ValidationPipe; Swagger at `/api/docs`.
- **Auth:** JWT bearer tokens; role → permission codes (`module:action`); Super Admin bypass.
- **Audit:** `AuditLog` on create/update/deactivate and auth events.
- **Integrations (later):** WhatsApp Business API + SMTP only when credentials exist (no fake delivery).

## Phase 1 database (live)

Core tables migrated:

- `User`, `Role`, `Permission`, `RolePermission`, `Session`, `PasswordResetToken`, `OtpCode`, `UserActivity`, `AuditLog`
- `Department`, `Employee`
- `Customer`, `CustomerContact`, `Lead`
- `Vendor`
- `Notification`, `Document` (foundation)

Later phases add products, BOM, inventory, rental equipment, service/job cards, invoices, etc. via new Prisma migrations — without breaking Phase 1 FKs.

## Role model (17)

Super Admin, Director, Admin, Sales Manager/Executive, Purchase Manager/Executive, Production Manager/Supervisor, Store Manager, Quality Control, Rental Manager, Service Manager/Engineer, Accounts Manager, HR Manager, Employee.

Each permission action: VIEW | CREATE | EDIT | DELETE | APPROVE | EXPORT | PRINT.

## Implementation order

1. Foundation (this phase) – auth, RBAC, dashboard, customers, vendors  
2. CRM & sales  
3. Manufacturing + purchase + inventory  
4. Rental  
5. Services  
6. Finance / GST  
7. Automation & reports  
8. Hardening & production deploy  

## Local run (no Docker)

Embedded PostgreSQL via `npm run db:up` (keep process alive), then migrate/seed and run API + web.
