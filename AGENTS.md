# AGENTS.md — Kho Nhà

> Agent-facing operating rules for **Kho Nhà** (technical name `homestock`), a household inventory PWA.
> Planned stack: TypeScript (strict), React, Vite, Tailwind CSS, shadcn/ui, TanStack Router/Query, React Hook Form + Zod, i18next, `vite-plugin-pwa` (`injectManifest`), and Supabase (Postgres, Auth, RLS, Storage, Realtime, Edge Functions, `pg_cron`), hosted on Cloudflare Pages.

## Status

Active development — v1.0.0 Ready & Deployed. Repo path: `C:\Users\Vu Bui\StudioProjects\homestock` on remote `https://github.com/huyvubui1609/homestock.git`. Deployed live on Cloudflare Pages (`https://homestock-7gx.pages.dev`). All product and technical decisions are recorded in [`docs/DECISIONS.md`](docs/DECISIONS.md). All milestones **M0 (Foundation)**, **M1 (Accounts and households)**, **M2 (Inventory)**, **M3 (Shopping)**, **M4 (Reminders and statistics)**, and **M5 (Hardening)** are fully implemented, verified in CI, and deployed to staging. Codebase is indexed by **CodeGraph** (`.codegraph/`) and mapped by **Graphify** (`graphify-out/`).

## Sources of Truth & Reading Order

Read in this order before designing or editing anything:

1. [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md) — scope, roles, schema, security, weak-network behavior, stack, milestones.
2. [`docs/DECISIONS.md`](docs/DECISIONS.md) — consolidated log of all accepted and superseded decisions.
3. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system architecture, main data flows, and trust boundaries.
4. [`docs/adr/`](docs/adr/README.md) — Architecture Decision Records (MADR-style; statuses `Proposed`, `Accepted`, `Superseded`, `Deprecated`). See [`0000-template.md`](docs/adr/0000-template.md) and [`0001-record-architecture-decisions.md`](docs/adr/0001-record-architecture-decisions.md).
5. [`docs/GLOSSARY.md`](docs/GLOSSARY.md) — canonical domain vocabulary.
6. [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md) — resolved-question index, remaining user actions, and milestone verification checks.

If code and docs disagree, **stop and ask**. Do not silently pick one side.
If a rule in this file conflicts with the current task, flag it and get sign-off before breaking it.

## Decision Records (ADRs)

Create a new ADR under `docs/adr/NNNN-<slug>.md` before implementing:
- A new dependency or external service.
- A database schema or data-modeling convention.
- A change to the auth, RLS, or security model.
- Any decision that is hard to reverse.

Never edit an `Accepted` ADR's decision. Write a new ADR and mark the old one `Superseded`.
Whenever a decision is added or superseded, update [`docs/DECISIONS.md`](docs/DECISIONS.md) in the same change.

## Workflow Rules

- **Mandatory Codebase Intelligence (CodeGraph & Graphify first):**
  - **Zero blind grep & zero mass file reads:** Never perform blind directory scans, mass `read_file` loops, or unstructured shell greps to explore code or find symbols.
  - **Symbol-level navigation $\rightarrow$ CodeGraph:** Always use the `codegraph_explore` MCP tool or shell `codegraph explore "<symbol>"` for locating functions, types, interfaces, routes, callers, or callees. CodeGraph retrieves verbatim source lines and exact dynamic-dispatch call paths in a single turn without wasting context tokens.
  - **Macro-architecture & dependencies $\rightarrow$ Graphify:** Always use `graphify query "<question>"`, `graphify path "<source>" "<target>"`, or review [`graphify-out/GRAPH_REPORT.md`](graphify-out/GRAPH_REPORT.md) to understand cross-module interactions, cluster boundaries, and god nodes.
  - **Strict Grep restrictions (exceptions only):** Use grep ONLY when strictly necessary for:
    1. Exact string literal or i18n translation key lookups (e.g. searching `"settings.offline_queue.title"` or `"inventory.empty"`).
    2. Non-code text or configuration files not indexed by AST (e.g. Markdown documentation, JSON configs, CSS utility classes, SQL migrations).
    3. Verifying exact regex patterns or syntax compliance across files after refactoring.
    *Never use grep as a lazy substitute for symbol navigation or architectural discovery.*
  - **Snapshot synchronization:** Run `codegraph sync .` and `graphify update .` when completing major feature phases to keep intelligence indexes locked to HEAD.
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

## Skills

Load these skills by name when the trigger applies. Do not reference machine-specific paths.
If a skill is unavailable in your environment, say so in your reply and follow the matching rules and invariants in this file instead.

### Supabase and Postgres
- **`supabase`**: Load before any Supabase task (Database, Auth, Storage, Realtime, Edge Functions, `pg_cron`, CLI/MCP, schema changes, or debugging errors). Check current docs and changelog first, and run `supabase db advisors` before committing migrations.
- **`supabase-postgres-best-practices`**: Load before writing or changing anything in Postgres (migrations, tables, columns, indexes, RLS policies and tests, triggers, functions, `pg_cron`, slow queries, or locking).
- **`supabase-security-audit`**: Run before merging changes touching database trust boundaries (RLS policies, grants, `SECURITY DEFINER` functions, views, Storage buckets/policies, multi-household DB isolation, migrations, and `anon` vs `service_role` key separation). Pair with `security-audit` for app and HTTP boundaries.

### Codebase Intelligence & Graph Navigation
- **`codegraph`**: Primary tool for all symbol exploration, call hierarchy checks, caller/callee tracing, and type definitions (`codegraph_explore` MCP or `codegraph explore "<symbol>"`).
- **`graphify`**: Primary tool for architectural questions, cross-file data flows, impact analysis, and dependency paths (`graphify query "<question>"`, `graphify path "<Source>" "<Target>"`). Consult `graphify-out/GRAPH_REPORT.md` before refactoring core modules.

### Quality and Security
- **`ponytail`**: Apply to all coding work (writing, fixing, refactoring, reviewing, or choosing dependencies). Make the smallest complete change and tag deliberate tradeoffs with `// shortcut: <limit>, <when to upgrade>`.
- **`ponytail-review`**: Run on diffs, commits, or PRs before merging (correctness, safety, scale, missing tests, speed, and bloat).
- **`ponytail-audit`**: Run at milestone ends (M0–M5) for a whole-repo quality audit.
- **`ponytail-debt`**: Run at milestone ends (M0–M5) to list `shortcut:` comments and flag entries missing a trigger.
- **`security-audit`**: Run in guidance mode on changes touching non-database trust boundaries (auth/OTP/OAuth flows, invite tokens, rate limits, CSP/`_headers`, service worker and Web Push, Edge Function HTTP handlers and webhooks, client bundle secret exposure, and new dependencies). Run the full 6-phase audit with report artifacts once before family rollout at the end of M5, and whenever explicitly requested. Do not duplicate DB/RLS checks owned by `supabase-security-audit`.

### UI and Design
Use all five UI skills together; do not drop any. Each skill owns its strength (see ADR 0040):
- **`impeccable`**: Own `PRODUCT.md` (`init`), screen scoping (`shape`), and review/refinement of existing UI (`critique`, `audit`, `harden`, `clarify`, `adapt`, `polish`, etc.). Generate `.impeccable/design.json` from `DESIGN.md` and update only the "Tokens and components" section of `DESIGN.md` via `document`.
- **`ui-ux-pro-max`**: Rule library for UX (accessibility, touch, forms, navigation, responsive) and stack guidance (`react`, `shadcn`, `html-tailwind`) consulted for every screen. Run `--design-system` once in M0 as research input saved to `docs/design/research/`; it feeds `hallmark` and does not define official tokens.
- **`hallmark`**: Set initial design direction in M0 from `PRODUCT.md` and `docs/design/research/`; own the "Direction" section of `DESIGN.md`; enforce its hard Floor and run `sloplint --render` for each new screen. Never use it on an existing design unless explicitly named (`redesign <path>`, `audit <path>`). Keep its CSS stamp comment in source (minifier strips it from release builds).
- **`design-system`**: Structure three-layer CSS tokens (primitive -> semantic -> component) in `src/styles/tokens.css` mapped into Tailwind `@theme`, component state matrices, and the CI hardcoded-value check (`validate-tokens`). Skip slide generation.
- **`ui-styling`**: Implement React components with shadcn/ui (Radix) + Tailwind CSS utilities, mobile-first layouts, and ARIA wiring.
- **Single `DESIGN.md` ownership:** Split `DESIGN.md` into two sections — "Direction" (owned by `hallmark`) and "Tokens and components" (structured by `design-system`, updated by `impeccable` `document`). Each skill edits only its own section; no skill overwrites the whole file.
- **Conflict rule:** When two skills disagree, the stricter standard wins. Standards in `AGENTS.md` are the floor; skills may raise them, never lower them.
- **Order for a new screen:** `impeccable shape` -> `ui-ux-pro-max` (UX/stack rules) -> `hallmark` (direction, or follow existing `DESIGN.md`) -> `design-system` (tokens, state matrices) -> `ui-styling` (implementation) -> `hallmark sloplint --render` + `impeccable critique/audit/harden/polish` -> `impeccable document` (update the tokens section of `DESIGN.md`).

## Project Invariants

Every change must preserve these invariants from `docs/PRODUCT_SPEC.md`:

- **RLS everywhere:** Enable Row Level Security on every table. Every household-owned table includes `household_id` with an index leading with `household_id`.
- **Role checks via `has_role`:** Check household permissions (`owner`, `admin`, `member`, `viewer`) through `has_role(household_id, min_role)` (`SECURITY DEFINER`, empty `search_path`).
- **Stock mutations via RPC only:** Change stock only through the `stock_*` Postgres functions (`stock_purchase`, `stock_consume`, `stock_open`, `stock_discard`, `stock_adjust`, `stock_undo`). Never `UPDATE items.quantity` directly from client code.
- **Idempotent movements:** Every stock movement carries a client-generated UUID `client_op_id` with a `UNIQUE (household_id, client_op_id)` constraint on the server.
- **Delta operations:** Send stock changes as deltas (consume 1, purchase 2), never absolute sets.
- **Money as integers:** Store money as `BIGINT` minor units (e.g., VND). Never use floating-point numbers.
- **UUID primary keys:** Use `UUID` for primary keys (supports offline/queued creation).
- **Auth:** Email + 6-digit OTP (primary) and Google OAuth (secondary) via Resend SMTP; no magic link and no Sign in with Apple.
- **Soft delete:** Archive user-created records with `archived_at` (or `deleted_at` for `households`) instead of hard deleting, preserving history.
- **Hashed invite tokens:** Store invite tokens only as SHA-256 hashes (`token_hash`). Never persist raw tokens.
- **Secrets isolation:** Never place the Supabase `service_role` key or other private keys (`age`, VAPID, Resend) in client code, browser bundles, or the repository.
- **i18n required:** Pass every user-facing string through i18next (Vietnamese default).
- **English developer artifacts:** Every developer-facing name must be English in kebab-case, snake_case, or camelCase per its context (technical name `homestock`, photo bucket `item-images`). No Vietnamese words, even without diacritics (for example `nha`, `kho`), in identifiers, package names, comments, file names, branch names, service resource names, test names, commit messages, PR text, or docs (except display brand name **Kho Nhà**, quoted UI strings, and data examples).
- **Strict TypeScript:** Keep `strict` enabled. No `any` without a short written justification.
- **Shared validation:** Define and share Zod schemas for forms and client/server boundaries.
- **UI baseline:** Touch targets ≥ 44×44 CSS px with ≥ 8px gap (stricter than the WCAG 2.2 AA SC 2.5.8 floor of 24×24 CSS px); contrast ≥ 4.5:1 for normal/placeholder text and ≥ 3:1 for large text, meaningful icons, and control boundaries (WCAG 2.2 AA); color never conveys status alone; mobile body and input text ≥ 16px (prevents iOS auto-zoom); visible focus rings and `prefers-reduced-motion` support; explicit loading, empty, error (with recovery), disabled, truncation/overflow, and offline-queue states.

## Testing Expectations

- **Cloud-only execution (ADR 0043):** All automated tests, typechecks, and linters run exclusively in GitHub Actions CI. Never execute test runners or Supabase CLI locally.
- **Database (pgTAP):** Add a pgTAP test for every `(role × table × operation)` whenever adding or changing tables, columns, or RLS policies. Executed in CI on runner via Supabase CLI local stack (`supabase db start` + `supabase test db`), filtered by path to run only on `supabase/**` changes to conserve CI minutes.
- **Logic (Vitest + Testing Library):** Test non-trivial business logic, branches, parsers, stock deltas, money math, validation, and offline queue behavior. Executed in CI.
- **End-to-end (Playwright):** Run user flows on both **Chromium** and **WebKit** at a phone viewport. Executed in CI with cached browser binaries.
- **Real device checks (BrowserStack):** Run physical device smoke checks on mobile Safari (iOS) and Chrome (Android) via BrowserStack against Cloudflare Pages preview URLs.
- **iOS WebKit PWA checks:** Verify PWA-specific features (install flow, 6-digit OTP login, Google OAuth redirect, Web Push, barcode scanner polyfill, offline persistence) for iOS WebKit behavior.

## Repository Layout

Established in **M0 (Foundation)**:

```text
.
├── .github/
│   └── workflows/   # CI (lint, typecheck, build, vitest, playwright, pgtap), staging deploy, cloud format patch
├── docs/            # Product spec, architecture, glossary, ADRs, design research, reviews
├── public/          # Favicon, PWA icons, and Cloudflare Pages _headers (CSP & caching)
├── src/
│   ├── components/  # Responsive 5-tab AppShell, empty states
│   ├── i18n/        # i18next config & Vietnamese locale (single source of UI copy)
│   ├── lib/         # Utility helpers (clsx, tailwind-merge)
│   ├── styles/      # 3-layer CSS design tokens (tokens.css) & Tailwind v4 theme
│   ├── sw/          # Service Worker (Workbox precache, Web Push, notificationclick)
│   ├── test/        # Vitest test setup
│   ├── App.tsx      # App router & shell integration
│   ├── index.css    # Tailwind entry point
│   └── main.tsx     # React DOM mount point
├── supabase/
│   ├── migrations/  # Postgres migrations (private schema, has_role, tables, RLS)
│   ├── tests/       # pgTAP authorization test suites
│   └── config.toml  # Supabase CLI project configuration
├── tests/
│   └── e2e/         # Playwright Chromium/WebKit smoke & BrowserStack suites
├── AGENTS.md
├── DESIGN.md
├── PRODUCT.md
└── README.md
```

## Commands

Strictly cloud-only (see [ADR 0043](docs/adr/0043-cloud-only-development-and-verification.md)). The local workstation is restricted to Git operations and text/code editing.
- **NEVER run locally:** `pnpm install`, `npm install`, `node_modules`, `pnpm run build`, `pnpm test`, `vitest`, `playwright`, `docker`, or `supabase`.
- **CI package scripts (run in GitHub Actions runners only):**
  - `pnpm run lint`: Lint with ESLint flat config.
  - `pnpm run format:check`: Format check with Prettier.
  - `pnpm run typecheck`: Type check via `tsc -b --noEmit`.
  - `pnpm run test:unit`: Run unit tests with Vitest.
  - `pnpm run test:e2e`: Run Playwright E2E tests (Chromium & WebKit mobile viewports).
  - `pnpm run build`: Production build via `tsc -b && vite build`.
- **Formatting:** dispatch the `Format` workflow, download its `format-patch` artifact, and apply it with `git apply` instead of running Prettier locally.
- **CI Supabase CLI commands (run in GitHub Actions runners only):**
  - `supabase db start`: Boot local stack in Linux CI.
  - `supabase test db`: Execute pgTAP test suites.
  - `supabase db push`: Apply migrations to Supabase staging project upon merge to `main`.
- **Interactive fallback:** GitHub Codespaces (180 core-hours/month via GitHub Pro) serves as an optional interactive fallback if emergency terminal debugging in a containerized Linux environment is required.

## Language Conventions

- **Developer artifacts (English):** All docs (`docs/`, `README.md`, `AGENTS.md`, ADRs, reviews, glossary), code, comments, identifiers, file names, commit messages, PR descriptions, and test names use American English.
- **App content (Vietnamese):** End-user text (UI labels, buttons, messages, notifications, emails, seed templates, onboarding copy) stays Vietnamese through `i18next` locale files (Vietnamese default). Never hard-code Vietnamese strings in components.
- **In docs:** Vietnamese is allowed only as quoted UI strings (paired with English meaning, e.g. `**Open one** (UI: "Mở 1 cái")`), data/search examples (e.g. searching `dau goi` matches `"Dầu gội"`), or the user-facing display name **Kho Nhà** (technical name `homestock`).
- **Naming rule:** Every developer-facing name must be English (kebab-case, snake_case, or camelCase per its context). Vietnamese words, even without diacritics, are not allowed in identifiers, package names, file names, branch names, or service resource names (see [ADR 0042](docs/adr/0042-english-technical-name-homestock.md)).
- **Vocabulary:** Use domain terms consistently per `docs/GLOSSARY.md`.

## Git Conventions

- **Remote repository:** `https://github.com/huyvubui1609/homestock.git` (pushed via non-interactive `$env:GITHUB_TOKEN` protocol).
- **Branching:** Trunk-based on `main`. Isolate risky experiments in short-lived `spike/<topic>` branches; delete dead ends.
- **Commits:** Small, focused commits using Conventional Commits (e.g., `docs: add architecture baseline`, `feat(stock): ...`, `fix(rls): ...`).
- **Releases:** Clean SemVer annotated tags (`v0.1.0`, `v1.0.0`).
- **Before committing:**
  1. Run relevant checks/tests (once configured in M0) with zero errors.
  2. Review the diff for scope, callers, missing tests, and `// shortcut:` tags.
  3. Check `.gitignore` and `git status`: never stage `.env*`, keys, service-role secrets, decrypted dumps/backups, or generated caches.
  4. Summarize what was verified and what remains unverified.
- **Safety:** Never force-push `main`.
