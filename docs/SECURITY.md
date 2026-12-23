# Security

## Authentication

- JWT bearer authentication through Passport.
- Passwords are stored as hashes.
- The API refuses to start in production without a strong `JWT_SECRET`.
- The two-factor bypass code works only outside production. Two-factor sign-in still uses the earlier demo scheme, and TOTP enrolment is not implemented.

## Authorization

- Endpoints declare permissions with `@Secured`.
- `SUPER_ADMIN` bypasses permission checks.
- Company access is limited to companies linked to the user. Requests carry `x-company-id`.
- Menu visibility follows permissions, and the API enforces permissions independently.
- Approval rules prevent self-approval where configured.
- Assigning a task to another employee requires a manager role.

## Portals

- Users linked to a customer or vendor can call only authentication endpoints and `/api/portal...`.
- Portal document lists and PDFs are limited to the linked party and allowed document types and statuses.
- Checked: the customer portal account received HTTP 403 for customer master, quotation list, dashboard and tasks, and for another customer's invoice PDF.

## Financial controls

- Posted journals must balance.
- Cancelling an approved financial document posts a reversal.
- Bank statement matches require `finance:approve`, equal amounts, matching direction and no reuse of a matched receipt or payment.
- AI proposals create drafts only after a person confirms them. The assistant has no tool to submit, approve, post, send or delete.

## Data protection

- Integration status reports configuration without credential values.
- AI credentials stay on the API server.
- Employee directory excludes salary and bank details.
- Database export in `backups/` is excluded from Git.

## Integrations

- Lead webhooks refuse calls while `WEBHOOK_SECRET` is empty.
- Email and WhatsApp sends require user confirmation.

## Open security items

- TOTP enrolment for privileged accounts.
- Production HTTPS and private database access depend on deployment configuration in `docs/DEPLOYMENT.md`.
- Rate limiting and file upload validation were not re-audited in this transformation.
