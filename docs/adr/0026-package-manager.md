# 0026. Choose JavaScript package manager (`pnpm`)

- **Status:** Accepted
- **Date:** 2026-12-30
- **Accepted date:** 2026-12-30

## Context

`PRODUCT_SPEC.md` did not pick a package manager for the frontend project. M0 needs one tool and lockfile in the repo so local dev machines, GitHub Actions CI, and Cloudflare Pages install the exact same dependency tree.

## Decision

Use **`pnpm`** with `pnpm-lock.yaml`, pinning the version via the `packageManager` field in `package.json` (managed through Corepack).

## Considered options

### Option A: `pnpm` (chosen)
- **Pros:** fast installs, disk-space savings via a shared store, strict `node_modules` isolation (reduces undeclared phantom dependency bugs), well supported on GitHub Actions and Cloudflare Pages.
- **Cons:** requires installing `pnpm` (or enabling Corepack) on dev machines and CI.

### Option B: `npm`
- **Pros:** bundled with Node.js, no extra tool to install.
- **Cons:** slower installs and a flat `node_modules` layout that hides missing dependencies in `package.json`.

### Option C: `bun`
- **Pros:** very fast install speeds.
- **Cons:** does not fully replace Node/Vitest/Playwright across all CI environments or Vite plugins; adds unnecessary compatibility variables for M0.

## Consequences

- **Positive:** compact lockfile, consistent CI/CD reproducibility, and early detection of undeclared dependencies.
- **Negative:** all documentation commands and CI workflows must use `pnpm` consistently instead of mixing with `npm`.
- **Risks:** Cloudflare Pages may need an explicit `pnpm` version setting to match `packageManager` (verify during M0 setup).

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 8, 10)
- Repo layout: [0027-single-app-layout.md](./0027-single-app-layout.md)
- Node.js version: [0029-nodejs-version.md](./0029-nodejs-version.md)
- Open questions: [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)
