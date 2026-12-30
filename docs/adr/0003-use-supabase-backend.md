# 0003. Use Supabase as the backend instead of a custom API server

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Kho Nhà needs relational data (households, members, items, lots, stock movements, purchases), atomic row-locked transactions, role-based authorization, authentication, private image storage, realtime sync for the shopping list, and scheduled notification jobs. Initial scale is small (a few hundred items per household, 1–2 MB database/year/household).

## Decision

Use Supabase as the sole backend, covering PostgreSQL, Auth, Row Level Security (RLS), Storage, Realtime, Edge Functions, and `pg_cron`. Do not build or operate a separate API server.

All sensitive business logic (stock mutations, role checks, snapshot prefetch) lives directly in Postgres functions or Edge Functions.

Accounted-for free plan limits:
- 500 MB database and 1 GB Storage (enough for roughly 10,000 100 KB WebP images).
- Free projects pause after 1 week of inactivity ([Supabase pricing](https://supabase.com/pricing)); production has daily family users, and staging can be resumed when needed.
- Once limits are exceeded, upgrade to the Pro plan (about $25 USD/month) without changing the static frontend.

## Considered options

### Option A: Supabase (selected)
- **Pros:** bundles Postgres, RLS, Auth, Storage, Realtime, Edge Functions, and `pg_cron` in one platform; strong relational modeling and transactions; standard SQL migrations; free plan suffices for v1.0.
- **Cons:** free plan lacks automatic backups and pauses when idle; partially couples the app to the Supabase SDK and Auth/Storage conventions.

### Option B: Custom API server (Node.js/Go + Postgres)
- **Pros:** full control over runtime, middleware, and routing with lower vendor coupling.
- **Cons:** requires building and maintaining Auth, authorization, image uploads, WebSocket realtime, cron scheduling, hosting, and server security. Too expensive to build and operate for a family app.

### Option C: Firebase (Firestore)
- **Pros:** strong offline SDK and quick Auth/Storage/Functions integration.
- **Cons:** inventory data is highly relational (lots, movements, purchases, spending statistics by month, category, and store) and requires row-locked transactions plus strict unique constraints. A NoSQL document model makes integrity enforcement and aggregate queries harder than Postgres.

## Consequences

- **Positive:** significantly shortens v1.0 delivery; keeps data-integrity logic next to the data in Postgres; supports local development via the Supabase CLI.
- **Negative:** requires setting up external backups for the free plan (see ADR 0022) and strong familiarity with RLS/`SECURITY DEFINER` to avoid security bugs.
- **Risks:** dependence on the Supabase platform. Mitigation: the core is plain PostgreSQL (schema, RLS, SQL functions), which can move to self-hosted Postgres later if needed.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 7, 8, 9)
- Multi-tenancy and RLS: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md)
- Stock changes via Postgres functions: [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md)
- Environments and CI/CD: [0021-environments-and-cicd.md](./0021-environments-and-cicd.md)
- Nightly database backup: [0022-nightly-database-backup.md](./0022-nightly-database-backup.md)
