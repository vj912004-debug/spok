# Legacy migrations (archived 20-12-2026)

These migrations could not rebuild the database from scratch:

- `20260312100000_phase1_machine_controls` was dated March, so it ran before the tables it alters existed.
- `20261212180000_phase2_hardening` contained only a comment: its changes (and those of several later edits) were applied with `prisma db push`, so about 35 tables, many columns and enum values existed only in `schema.prisma`.

They were replaced by one baseline, `prisma/migrations/20261216000000_baseline`, generated from the schema as it stood. No table, column or row was dropped. Every later change is a normal additive migration on top of the baseline.

## Existing databases (created from the old history or with `db push`)

1. Back up: `pg_dump -Fc "$DATABASE_URL" > before-baseline.dump`
2. Check the database matches the baseline schema (no output means it matches):
   `npx prisma migrate diff --from-url "$DATABASE_URL" --to-migrations prisma/migrations --shadow-database-url "$SHADOW_URL" --script`
   If it prints SQL, review it and apply it by hand before step 3.
3. Mark the baseline as applied without running it:
   `npx prisma migrate resolve --applied 20261216000000_baseline`
4. Then `npx prisma migrate deploy` applies the newer migrations.
