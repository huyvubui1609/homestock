# 0023. Multi-layer testing strategy (Vitest, Playwright, pgTAP)

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The two highest-risk areas of Kho Nhà are: (1) data leaks or wrong permissions across households/roles in the multi-user database, and (2) UI/PWA/WebKit bugs on phones (especially iOS Safari/PWA) plus lot, expiry, and weak-network queue logic.

## Decision

Apply 3 automated test layers run in CI on every PR:

1. **Unit & component tests (`Vitest` + `Testing Library`):** test client-side logic (effective expiry, Zod validation, mutation queue, UI components).
2. **End-to-end tests (`Playwright`):** run on both **Chromium** and **WebKit** at a phone viewport to cover core user flows and catch Safari/iOS WebKit differences.
3. **Database & RLS tests (`pgTAP`):** run on local Supabase. Tests are mandatory for **every (role × table × operation) tuple** (including cross-household access, all 4 roles `owner`/`admin`/`member`/`viewer`, and `stock_*` functions). This is the primary security gate before opening the app to multiple families.

Beyond automated testing, M5 requires manual testing on physical iPhone and Android devices (specifically Home Screen install, Google OAuth, web push, and barcode scanning).

## Considered options

### Option A: Vitest + Testing Library + Playwright (Chromium & WebKit) + pgTAP (selected)
- **Pros:** standard tools for the Vite/Supabase ecosystem; tests RLS/SQL directly at the database layer; Playwright WebKit catches iOS issues early.
- **Cons:** longer CI runs because CI must boot local Supabase and install Chromium/WebKit browsers.

### Option B: UI / E2E tests on Chromium only
- **Pros:** simpler setup and faster CI.
- **Cons:** does not cover the full (role × table × operation) matrix against direct PostgREST access and misses WebKit/iOS-specific bugs.

### Option C: Manual testing on staging before releases
- **Pros:** no effort spent writing tests.
- **Cons:** not repeatable when editing RLS or stock functions in later milestones, and easy to miss cross-household leaks when expanding.

## Consequences

- **Positive:** higher confidence when changing schema, RLS, and PL/pgSQL functions; fewer layout breaks and incompatible APIs on iOS.
- **Negative:** requires maintaining test fixtures and seeds for both local Supabase and Playwright.
- **Risks:** Playwright WebKit on Linux CI does not perfectly match standalone PWA behavior on real iOS (push, Google OAuth, camera). Mitigation: keep manual device testing at M1, M2, and M5.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 7, 8, 9, 10)
- Multi-tenancy and RLS: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md)
- Stock changes via Postgres functions: [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md)
- CI/CD workflow: [0021-environments-and-cicd.md](./0021-environments-and-cicd.md)
