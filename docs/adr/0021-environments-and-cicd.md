# 0021. Separate staging/production environments and CI/CD workflow

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The Kho Nhà database contains many atomic stock functions, integrity constraints, and RLS policies. Pushing untested migrations directly to the environment used by family members could corrupt data or open security holes.

## Decision

Maintain **2 separate free Supabase projects**: `staging` and `production`, along with a CI/CD workflow on GitHub Actions + Cloudflare Pages:

- **Schema management:** every database change goes through **Supabase CLI migrations** stored in the repo. Do not edit schema manually in the dashboard.
- **Type sync:** automatically generate TypeScript types from the Supabase schema so the frontend always matches the DB.
- **Free plan note:** free projects pause after 1 week of inactivity ([Supabase pricing](https://supabase.com/pricing)). `production` has daily users so it will not pause; if `staging` pauses, resume it when needed.

**3-step CI/CD flow:**
1. **Pull Request:** run lint, typecheck, Vitest, pgTAP on local Supabase, Playwright, and create a preview deployment on Cloudflare Pages.
2. **Merge to `main`:** run migrations on `staging` and deploy the frontend to `staging`.
3. **Create a release tag:** run migrations on `production` (manual approval required), then deploy the frontend to `production`.

## Considered options

### Option A: `staging` + `production` + migrations in repo + manual approval for prod (selected)
- **Pros:** validates migrations and auth/push flows in a real environment before reaching family members; full schema history lives in git; makes use of 2 free projects.
- **Cons:** requires configuring and keeping secrets and Auth/Resend settings in sync across two environments; `staging` may pause after 1 week of inactivity.

### Option B: Use a single Supabase project
- **Pros:** less configuration.
- **Cons:** every experimental migration or RLS bug directly affects real family data.

### Option C: Automatically push every commit on `main` straight to `production`
- **Pros:** faster releases.
- **Cons:** no gate to inspect changes before altering the live database schema (SQL migrations are harder to roll back than frontend code).

## Consequences

- **Positive:** schema changes are repeatable, frontend types stay aligned with the DB, and there is a manual approval gate before touching production data.
- **Negative:** GitHub Environments and secrets must be managed carefully for both `staging` and `production`.
- **Risks:** a migration that alters columns still in use by an open old frontend (while the PWA has not refreshed its SW) can cause temporary errors. Mitigation: prefer backward-compatible (expand-and-contract) migrations for breaking schema changes.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 8, 9, 10)
- Use Supabase as backend: [0003-use-supabase-backend.md](./0003-use-supabase-backend.md)
- Cloudflare Pages hosting: [0020-cloudflare-pages-hosting.md](./0020-cloudflare-pages-hosting.md)
- Testing strategy: [0023-testing-strategy.md](./0023-testing-strategy.md)

## Implementation notes

Added from [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Use a **scoped Personal Access Token** for `SUPABASE_ACCESS_TOKEN` in CI instead of a classic token. Note that `SUPABASE_DB_PASSWORD` is not restricted by PAT scopes, so keep `staging` and `production` GitHub Environments separate (manual approval required for prod) ([SEC-09](../reviews/2026-12-30-supabase-security-review.md#sec-09)).
