# 0045. Upgrade Vitest to 5.1.2 for secure unit testing

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

The 2027 dependency audit identified the existing Vitest 3 line as insecure. Vitest 5.1.2 is compatible with the repository's Node 26 requirement and accepts Vite 6.4 or later.

The lockfile already resolves Vite 6.4.6 and plugin-react 4.7.0, so the unit-test migration does not require speculative upgrades to Vite, plugin-react, TypeScript, or Node type declarations.

## Decision

Upgrade `vitest` to `^5.1.2`, generate `pnpm-lock.yaml` only through GitHub Actions, and keep the existing Vite, plugin-react, TypeScript, and Node types dependency lines unchanged.

Migrate test source and Vitest configuration only when CI identifies an API or configuration incompatibility.

## Considered options

### Option A: Vitest 5.1.2 (selected)
- **Pros:** resolves the audit finding and supports the repository's Node 26 toolchain.
- **Cons:** introduces a major-version migration that can expose changed test APIs or configuration behavior.

### Option B: Minimum secure Vitest 4.1.11
- **Pros:** smaller major-version jump.
- **Cons:** the audit prefers a later maintained line, and 5.1.2 is compatible with the demonstrated Vite 6 toolchain.

### Option C: Upgrade Vite and adjacent tooling speculatively
- **Pros:** may simplify dependency resolution.
- **Cons:** broadens migration risk without evidence that the existing toolchain fails.

## Consequences

- **Positive:** removes the identified insecure Vitest 3 line and keeps toolchain changes bounded.
- **Negative:** tests and configuration may require source migrations for Vitest 5 behavior.
- **Risks:** CI can expose incompatibilities with jsdom or deprecated APIs. Mitigation: fix only demonstrated failures and rerun the cloud unit-test job.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (testing strategy)
- Testing strategy: [0023-testing-strategy.md](./0023-testing-strategy.md)
- Cloud-only verification: [0043-cloud-only-development-and-verification.md](./0043-cloud-only-development-and-verification.md)
