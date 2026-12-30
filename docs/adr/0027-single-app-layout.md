# 0027. Single-app repository layout instead of a monorepo

- **Status:** Accepted
- **Date:** 2026-12-30
- **Accepted date:** 2026-12-30

## Context

The project has a single frontend PWA (React + Vite) and one backend directory for Supabase config, migrations, and Edge Functions. There is no native mobile app, separate admin dashboard, or package shared across multiple repos. `PRODUCT_SPEC.md` did not specify a directory layout.

## Decision

Use a **single-app** layout at the repo root (`src/` + `supabase/` + `tests/`):
- `src/`: React + TypeScript source, service worker, i18n, Zod schemas, and generated Supabase types.
- `supabase/`: SQL migrations, sample seeds, Edge Functions (Deno), and pgTAP tests.
- `tests/`: Playwright tests.
- `docs/`: documentation and ADRs.

Do not use a monorepo (Turborepo, Nx, or pnpm workspaces) in v1.0.

## Considered options

### Option A: Single app (`src/` + `supabase/`) (chosen)
- **Pros:** simplest build, lint, test, CI, and Cloudflare Pages configuration; no unnecessary abstraction layer.
- **Cons:** if multiple apps appear after v1.0 (for example a separate admin site or native mobile app), shared packages will need to be extracted then.

### Option B: Monorepo (workspaces + Turborepo)
- **Pros:** ready to split into `apps/web`, `packages/shared-schemas`, and `apps/admin`.
- **Cons:** wastes time configuring Vite/TypeScript/Playwright/Cloudflare Pages resolution in M0 when there is only one frontend app.

## Consequences

- **Positive:** faster M0 kickoff, shorter paths, no internal package dependency management.
- **Negative:** keep clean module boundaries inside `src/` (for example separating `src/schemas/` for Zod and `src/lib/` for pure logic) so extraction later is straightforward.
- **Risks:** Supabase Edge Functions run on Deno, so importing schemas from `src/` must avoid pulling in browser-only modules.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 8, 10)
- Frontend stack: [0014-frontend-stack.md](./0014-frontend-stack.md)
- Package manager: [0026-package-manager.md](./0026-package-manager.md)
- Open questions: [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)
