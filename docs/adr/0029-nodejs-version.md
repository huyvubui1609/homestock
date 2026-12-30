# 0029. Pin Node.js LTS version for development and CI

- **Status:** Accepted
- **Date:** 2026-12-30
- **Accepted date:** 2026-12-30

## Context

Vite, Vitest, Playwright, ESLint, and Cloudflare Pages builds all run on Node.js. `PRODUCT_SPEC.md` did not pin a minimum Node.js version or align it across dev machines, GitHub Actions, and Cloudflare Pages.

## Decision

Pin the **Node.js Active LTS release at M0 kickoff** (expected Node 26, see [Node.js Previous Releases](https://nodejs.org/en/about/previous-releases)). During M0, verify Vite, Supabase CLI, Playwright, and Cloudflare Pages builds on that release; if incompatible, fall back to **Node 24 LTS**. Pin consistently in all 3 places:
- `.nvmrc` at the repo root (and/or `.node-version` for Cloudflare Pages to read directly).
- `engines.node` in `package.json`.
- `node-version-file` in GitHub Actions workflows.

## Considered options

### Option A: Pin a single Node.js LTS via `.nvmrc` + `engines` (chosen)
- **Pros:** consistent behavior across dev machines, CI, and Cloudflare Pages builds; prevents major-version drift across machines.
- **Cons:** requires periodic upgrades when the older LTS line reaches end of life.

### Option B: Always use the latest Current release
- **Pros:** earliest access to new JS/Node features.
- **Cons:** higher chance of compatibility issues with Vite/ESLint/Playwright plugins or lack of default support on Cloudflare Pages.

### Option C: Do not pin a version (use each environment's default)
- **Pros:** no extra config files.
- **Cons:** builds may pass locally and break in CI or Cloudflare Pages due to Node version differences.

## Consequences

- **Positive:** reproducible build environment that upgrades cleanly in a single controlled PR.
- **Negative:** the exact version number must be recorded when M0 starts and verified on Cloudflare Pages.
- **Risks:** no exact version is pinned yet because M0 initialization has not run; update this ADR once pinned (or supersede it if changing major LTS lines).

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 8, 9, 10)
- Package manager: [0026-package-manager.md](./0026-package-manager.md)
- Open questions: [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)
