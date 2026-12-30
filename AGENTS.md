# AGENTS.md — Kho Nhà

> Agent-facing operating rules for **Kho Nhà** (tentative name), a household inventory PWA.
> Planned stack: TypeScript (strict), React, Vite, Tailwind CSS, shadcn/ui, TanStack Router/Query, React Hook Form + Zod, i18next, `vite-plugin-pwa` (`injectManifest`), and Supabase (Postgres, Auth, RLS, Storage, Realtime, Edge Functions, `pg_cron`), hosted on Cloudflare Pages.

## Status

Documentation only. No application code, `package.json`, or Supabase project exists yet.
Next milestone: **M0 (Foundation)** per `docs/PRODUCT_SPEC.md` section 10.

## Sources of Truth & Reading Order

Read in this order before designing or editing anything:

1. [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md) — scope, roles, schema, security, weak-network behavior, stack, milestones.
2. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system architecture, main data flows, and trust boundaries.
3. [`docs/adr/`](docs/adr/README.md) — Architecture Decision Records (MADR-style, Vietnamese; statuses `Proposed`, `Accepted`, `Superseded`, `Deprecated`). See [`0000-template.md`](docs/adr/0000-template.md) and [`0001-ghi-lai-quyet-dinh-kien-truc.md`](docs/adr/0001-ghi-lai-quyet-dinh-kien-truc.md).
4. [`docs/GLOSSARY.md`](docs/GLOSSARY.md) — canonical domain vocabulary.
5. [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md) — unresolved product and technical decisions.

If code and docs disagree, **stop and ask**. Do not silently pick one side.
If a rule in this file conflicts with the current task, flag it and get sign-off before breaking it.

## Decision Records (ADRs)

Create a new ADR under `docs/adr/NNNN-<slug>.md` before implementing:
- A new dependency or external service.
- A database schema or data-modeling convention.
- A change to the auth, RLS, or security model.
- Any decision that is hard to reverse.

Never edit an `Accepted` ADR's decision. Write a new ADR and mark the old one `Superseded`.

## Workflow Rules

- **Read before writing:** Inspect the task, relevant docs, and every file your change touches. List affected callers, tests, fixtures, config, and exports, plus any risk of data loss or exposure.
- **Smallest complete change (YAGNI):** Skip unrequested features, options, wrappers, and "for later" code. Reuse existing helpers, components, platform APIs, and installed dependencies before adding new code or packages.
- **Hit every affected surface:** When changing a rule, field, or action, update all affected entry points, shared logic, reverse states (undo, archive/restore, dismiss), translations, and docs.
- **Bug fixes:** Find every caller first and fix the root cause once in shared code.
- **Preserve safety:** Keep existing error handling and validation when moving or merging code. Never cut validation at trust boundaries, data-loss guards, security, or accessibility.
- **Comments:** Default to none. Write a short comment (1–4 lines) only for a constraint, invariant, or external quirk the code cannot show. Mark intentional tradeoffs with `// shortcut: <limit>, <when to upgrade>`.
- **Ask before destructive actions:** Confirm before deleting data, dropping schema objects, force-pushing, or modifying staging/production environments. Never point dev or test commands at live user data.
- **Process safety:** Stop only PIDs you started; never kill processes by name or path pattern.
- **Documentation upkeep:** Record durable decisions and cross-boundary constraints, not file catalogs or code walkthroughs. Rewrite or remove stale text instead of appending conflicting notes. Do not commit scratch plans or PR-only screenshots.
- **Verify and report honestly:** Run relevant checks before claiming a task is done. End every reply with 1–2 plain sentences stating what was skipped or unverified and any technical risk the user must know.

## Project Invariants

Every change must preserve these invariants from `docs/PRODUCT_SPEC.md`:

- **RLS everywhere:** Enable Row Level Security on every table. Every household-owned table includes `household_id` with an index leading with `household_id`.
- **Role checks via `has_role`:** Check household permissions (`owner`, `admin`, `member`, `viewer`) through `has_role(household_id, min_role)` (`SECURITY DEFINER`, empty `search_path`).
- **Stock mutations via RPC only:** Change stock only through the `stock_*` Postgres functions (`stock_purchase`, `stock_consume`, `stock_open`, `stock_discard`, `stock_adjust`, `stock_undo`). Never `UPDATE items.quantity` directly from client code.
- **Idempotent movements:** Every stock movement carries a client-generated UUID `client_op_id` with a unique constraint on the server.
- **Delta operations:** Send stock changes as deltas (consume 1, purchase 2), never absolute sets.
- **Money as integers:** Store money as `BIGINT` minor units (e.g., VND). Never use floating-point numbers.
- **UUID primary keys:** Use `UUID` for primary keys (supports offline/queued creation).
- **Auth:** Email + 6-digit OTP (primary) and Google OAuth (secondary) via Resend SMTP; no magic link and no Sign in with Apple.
- **Soft delete:** Archive user-created records with `archived_at` (or `deleted_at` for `households`) instead of hard deleting, preserving history.
- **Hashed invite tokens:** Store invite tokens only as SHA-256 hashes (`token_hash`). Never persist raw tokens.
- **Secrets isolation:** Never place the Supabase `service_role` key or other private keys (`age`, VAPID, Resend) in client code, browser bundles, or the repository.
- **i18n required:** Pass every user-facing string through i18next (Vietnamese default).
- **Strict TypeScript:** Keep `strict` enabled. No `any` without a short written justification.
- **Shared validation:** Define and share Zod schemas for forms and client/server boundaries.
- **UI baseline:** Minimum 44×44px touch targets, WCAG 2.1 AA contrast (≥ 4.5:1), and explicit handling for loading, empty, error, truncation, and offline-queue states.

## Testing Expectations

- **Database (pgTAP):** Add a pgTAP test for every `(role × table × operation)` whenever adding or changing tables, columns, or RLS policies.
- **Logic (Vitest + Testing Library):** Test non-trivial business logic, branches, parsers, stock deltas, money math, validation, and offline queue behavior.
- **End-to-end (Playwright):** Run user flows on both **Chromium** and **WebKit** at a phone viewport.
- **iOS WebKit PWA checks:** Verify PWA-specific features (install flow, 6-digit OTP login, Google OAuth redirect, Web Push, barcode scanner polyfill, offline persistence) for iOS WebKit behavior.

## Repository Layout (PLANNED)

Not created yet; final layout will be fixed in **M0**.

```text
.
├── docs/          # Product spec, architecture, glossary, open questions, ADRs (Vietnamese)
├── src/           # Planned: React/Vite PWA source (features, shared, i18n, sw)
├── supabase/      # Planned: CLI config, migrations, seed, Edge Functions, pgTAP tests
├── tests/         # Planned: Playwright E2E specs (Chromium + WebKit)
├── AGENTS.md
└── README.md
```

## Commands

TBD until **M0** creates `package.json`, CI workflows, and `supabase/config.toml`.
Do not invent or assume npm, pnpm, Vitest, Playwright, or Supabase CLI scripts before M0 defines them.

## Language Conventions

- **Vietnamese:** Product and architecture docs under `docs/` and root `README.md`.
- **English:** Code, identifiers, comments, commit messages, PR descriptions, and `AGENTS.md`.
- **Vocabulary:** Use domain terms consistently per `docs/GLOSSARY.md`.

## Git Conventions

- **No remote yet:** Do not run `git push`, configure remotes, or open PRs unless asked.
- **Branching:** Trunk-based on `main`. Isolate risky experiments in short-lived `spike/<topic>` branches; delete dead ends.
- **Commits:** Small, focused commits using Conventional Commits (e.g., `docs: add architecture baseline`, `feat(stock): ...`, `fix(rls): ...`).
- **Releases:** Clean SemVer annotated tags (`v0.1.0`, `v1.0.0`).
- **Before committing:**
  1. Run relevant checks/tests (once configured in M0) with zero errors.
  2. Review the diff for scope, callers, missing tests, and `// shortcut:` tags.
  3. Check `.gitignore` and `git status`: never stage `.env*`, keys, service-role secrets, decrypted dumps/backups, or generated caches.
  4. Summarize what was verified and what remains unverified.
- **Safety:** Never force-push `main`.
