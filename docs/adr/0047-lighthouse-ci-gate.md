# 0047. Lighthouse CI gate for production builds

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

To catch regressions in best practices, performance, and accessibility early, pull requests and main pushes require an automated audit against production preview builds. Adding heavy CLI tools and Chromium binaries directly to repository dependencies increases package bloat and install times, whereas running unpinned CI tools can produce non-reproducible build failures.

## Decision

Run `@lhci/cli@0.15.1` via `pnpm dlx` inside the existing GitHub Actions `build` job against `vite preview`, configured by `lighthouserc.json`. The CLI dependency is pinned to version 0.15.1 and is not added to `package.json`.

The gate audits the sign-in screen (the unauthenticated entry point available during CI preview runs without credentials). Current Lighthouse releases do not provide a dedicated PWA audit category. A score below 0.9 on `best-practices` fails the job as an error, while an `accessibility` score below 0.9 reports a warning.

## Considered options

### Option A: Pinned `@lhci/cli` via `pnpm dlx` in the build job (selected)
- **Pros:** Enforces best-practices quality gate on production builds, pins tool version deterministically, avoids adding heavyweight auditing dependencies to `package.json`, and conserves GitHub Actions minutes by reusing the build job container.
- **Cons:** Audits only the sign-in screen; does not audit authenticated views in CI.

### Option B: Add `@lhci/cli` to `devDependencies`
- **Pros:** Managed through `package.json` lockfile.
- **Cons:** Bloats `node_modules` and install time across every CI job and local development checkout.

### Option C: Separate GitHub Actions workflow or job for Lighthouse
- **Pros:** Isolated job status.
- **Cons:** Wastes CI runner minutes spinning up separate containers and rebuilding the app.

## Consequences

- **Positive:** Automated prevention of best-practice regressions on production builds with zero `package.json` bloat.
- **Negative:** Build job duration increases slightly to spin up local preview and run Lighthouse.
- **Risks:** Flaky network or timing in headless Chromium during preview audits; mitigated by running against local `vite preview` with static assets.

## Related

- Cloud-only CI: [ADR 0043](./0043-cloud-only-development-and-verification.md)
- Product specification: [Quality gates and testing expectations](../PRODUCT_SPEC.md)
- CI workflow: [.github/workflows/ci.yml](../../.github/workflows/ci.yml)
