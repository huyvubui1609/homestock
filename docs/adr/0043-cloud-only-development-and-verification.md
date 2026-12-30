# 0043. Cloud-only development and verification

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The primary development machine is resource-constrained (low CPU, memory, and disk I/O). Running heavy developer tooling locally—such as `pnpm install`, maintaining extensive `node_modules`, running Vite dev servers/builders, executing Vitest suites, running Playwright browser heads/headless processes, running Docker engines, or booting the local Supabase CLI stack—causes severe system degradation, out-of-memory crashes, and development friction.

A cloud-first execution model is needed where the local workstation is strictly reserved for text editing and Git operations, while all builds, static analysis, unit tests, integration tests, database validation, and multi-device verification are offloaded to cloud runners and services.

This decision supplements [0021-environments-and-cicd.md](./0021-environments-and-cicd.md) and [0023-testing-strategy.md](./0023-testing-strategy.md).

## Decision

1. **Local Environment Boundary:**
   - The local workstation is strictly limited to Git version control operations and editing source/documentation files.
   - Never run `pnpm install`, `npm install`, `vite`, `vitest`, `playwright`, `docker`, or `supabase` commands locally.
   - No `node_modules` directory or local database containers exist on the development machine.
   - Subagents and developers must push code changes to GitHub branches and verify correctness by inspecting GitHub Actions CI logs.

2. **Automated Verification in CI (GitHub Actions):**
   - CI is the sole execution environment for all automated checks on every pull request:
     - Code linting (ESLint) and formatting checks (Prettier).
     - Strict TypeScript type-checking (`tsc --noEmit`).
     - Unit and component tests (Vitest + Testing Library).
     - End-to-end tests (Playwright running Chromium and WebKit at a phone viewport).
     - Database and RLS authorization tests (pgTAP executed on the runner using Supabase CLI local stack: `supabase db start` followed by `supabase test db`).

3. **Actions Compute Budget Optimization (GitHub Pro):**
   - GitHub Pro provides a compute allowance of USD 18/month (approximately 3,000 Linux runner minutes/month).
   - To prevent quota exhaustion:
     - **Concurrency control:** enforce `concurrency: group: ${{ github.workflow }}-${{ github.ref }}, cancel-in-progress: true` across all PR workflows so obsolete runs are terminated immediately upon new commits.
     - **Path-based job triggers:** run the resource-intensive Supabase database job (`supabase db start` + `supabase test db`) only when changes touch `supabase/**` or related migration/test files.
     - **Aggressive dependency caching:** cache the `pnpm` store (`actions/setup-node` / `pnpm/action-setup`), Playwright browser binaries (`~/.cache/ms-playwright`), and the Supabase CLI executable across CI runs.

4. **Real-Device Verification (BrowserStack):**
   - Physical device verification for mobile Safari (iOS) and Chrome (Android) will run via BrowserStack Live / Automate.
   - At M0, verify whether Playwright on BrowserStack supports real iOS devices; if not supported, utilize BrowserStack's supported test runner (or automated Appium/WebDriver / manual smoke protocol) for a compact smoke suite.

5. **Preview Deployments & Staging:**
   - Cloudflare Pages Git integration automatically builds and deploys ephemeral preview environments for every pull request, allowing visual and functional inspection on real phones without local servers.
   - Merges to `main` automatically trigger database migration sync (`supabase db push`) to the Supabase `staging` project and deployment to Cloudflare Pages staging.

6. **Interactive Fallback (GitHub Codespaces):**
   - GitHub Pro includes 180 core-hours/month of GitHub Codespaces.
   - Codespaces is reserved strictly as an optional, on-demand interactive fallback for emergency debugging sessions where terminal access to a running Linux environment with Docker is essential. It is not used for everyday automated flows.

## Considered options

### Option A: Cloud-only verification via GitHub Actions, BrowserStack, and Cloudflare Pages (selected)
- **Pros:** eliminates all local machine load; reproducible clean-room testing on every PR; matches production CI/CD from day one; protects the developer's hardware from resource starvation.
- **Cons:** feedback loops require waiting for GitHub Actions runs and reviewing CI logs rather than instant local test reruns.

### Option B: Local Docker and headless testing
- **Pros:** instant feedback without internet round-trips.
- **Cons:** local machine hardware is incapable of sustaining Docker + Supabase containers + Playwright WebKit browsers simultaneously, leading to freezes and aborted runs.

### Option C: Develop entirely inside GitHub Codespaces
- **Pros:** full remote Linux environment with Docker pre-configured.
- **Cons:** consumes the 180 core-hours monthly budget rapidly if kept open for standard development sessions; editing in local editor is faster and more ergonomic for text manipulation.

## Consequences

- **Positive:** zero risk of local out-of-memory or high CPU lockups; enforces clean, deterministic CI scripts and reliable multi-platform tests.
- **Negative:** debugging failed tests requires reading CI logs or artifact traces; subagents must be instructed never to invoke package manager install commands locally.
- **Risks:** GitHub Actions usage could exceed the USD 18/month Pro allotment if wasteful re-runs occur. Mitigation: strict `cancel-in-progress` concurrency, path filters for the DB stack, and dependency caching.

## Related

- Supplements: [0021-environments-and-cicd.md](./0021-environments-and-cicd.md)
- Supplements: [0023-testing-strategy.md](./0023-testing-strategy.md)
- Hosting: [0020-cloudflare-pages-hosting.md](./0020-cloudflare-pages-hosting.md)
- Operating instructions: [AGENTS.md](../../AGENTS.md)
