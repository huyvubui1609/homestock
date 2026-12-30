# 0028. Choose lint and format tooling (ESLint + Prettier)

- **Status:** Accepted
- **Date:** 2026-12-30
- **Accepted date:** 2026-12-30

## Context

The PR CI workflow requires lint and formatting checks. `PRODUCT_SPEC.md` did not specify exact tools. The React, strict TypeScript, Tailwind CSS, `shadcn/ui`, and TanStack Router/Query stack relies on ecosystem-specific lint plugins (hooks, accessibility, query keys).

## Decision

Use **ESLint** (flat config) with **Prettier** for static analysis and formatting of JavaScript/TypeScript/CSS. Run them via the `lint` and `format:check` scripts in CI. Reason for keeping ESLint instead of Biome: the project needs `react-hooks`, `jsx-a11y`, and `@tanstack/eslint-plugin-query`.

## Considered options

### Option A: ESLint + Prettier (chosen)
- **Pros:** full compatibility with React (`react-hooks`, `jsx-a11y`), TanStack Query, and `shadcn/ui`; well-documented and easy to integrate with editors.
- **Cons:** slower than Rust-based tools; requires disabling formatting rule conflicts between ESLint and Prettier.

### Option B: Biome
- **Pros:** one tool replacing both ESLint and Prettier, very fast, compact config.
- **Cons:** specialized plugins (such as TanStack Query/Router ESLint rules or granular JSX a11y checks) may not match ESLint parity when M0 starts.

### Option C: Oxlint + Prettier
- **Pros:** very fast linting.
- **Cons:** narrower React/TanStack plugin coverage than ESLint.

## Consequences

- **Positive:** catches React hooks, strict TypeScript, and basic accessibility mistakes before PR merge.
- **Negative:** adds a few devDependencies and config files (`eslint.config.*`, `.prettierrc`).
- **Risks:** overly strict rules upfront can slow down M0 coding; start with recommended presets for TypeScript, React Hooks, and basic a11y.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 8, 9, 10)
- Frontend stack: [0014-frontend-stack.md](./0014-frontend-stack.md)
- CI/CD workflow: [0021-environments-and-cicd.md](./0021-environments-and-cicd.md)
- Open questions: [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)
