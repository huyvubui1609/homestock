# Architecture Decision Records (ADR) Index

Technical decisions for Kho Nhà are recorded following [0001-record-architecture-decisions.md](./0001-record-architecture-decisions.md) (naming and language updated by [0041-english-for-developer-artifacts.md](./0041-english-for-developer-artifacts.md)). The template for new ADRs is in [0000-template.md](./0000-template.md).

## ADR List

| No. | Decision | Status | Date |
|---|---|---|---|
| 0001 | [Record architecture decisions with ADRs](./0001-record-architecture-decisions.md) | Accepted | 2026-12-30 |
| 0002 | [Build the app as a PWA instead of a native app](./0002-build-as-pwa.md) | Accepted | 2026-12-30 |
| 0003 | [Use Supabase as the backend instead of building a custom API server](./0003-use-supabase-backend.md) | Accepted | 2026-12-30 |
| 0004 | [Multi-household tenancy and authorization with RLS](./0004-multi-household-tenancy-and-rls.md) | Accepted | 2026-12-30 |
| 0005 | [Database design conventions](./0005-database-conventions.md) | Accepted | 2026-12-30 |
| 0006 | [Classify items along three independent dimensions](./0006-three-classification-dimensions.md) | Accepted | 2026-12-30 |
| 0007 | [Copy templates per household instead of sharing them](./0007-copy-templates-per-household.md) | Accepted | 2026-12-30 |
| 0008 | [Count quantities by package using integers](./0008-integer-package-counting.md) | Accepted | 2026-12-30 |
| 0009 | [Manage lots and expiry dates (including period after opening)](./0009-lots-and-expiry.md) | Accepted | 2026-12-30 |
| 0010 | [Change stock only through atomic Postgres functions](./0010-stock-changes-via-postgres-functions.md) | Accepted | 2026-12-30 |
| 0011 | [Weak-network strategy (mutation queue, not full offline)](./0011-weak-network-strategy.md) | Accepted | 2026-12-30 |
| 0012 | [Authenticate with 6-digit email OTP and Google via Resend SMTP](./0012-otp-and-google-auth.md) | Accepted | 2026-12-30 |
| 0013 | [Invite mechanism with random tokens stored only as SHA-256 hashes](./0013-hashed-invite-tokens.md) | Accepted | 2026-12-30 |
| 0014 | [Frontend stack](./0014-frontend-stack.md) | Accepted | 2026-12-30 |
| 0015 | [Package the PWA with `vite-plugin-pwa` in `injectManifest` mode](./0015-pwa-inject-manifest.md) | Accepted | 2026-12-30 |
| 0016 | [Barcode scanning with the `barcode-detector` polyfill](./0016-barcode-scanning.md) | Accepted | 2026-12-30 |
| 0017 | [Compress images client-side to WebP and store in a private bucket](./0017-product-images.md) | Accepted | 2026-12-30 |
| 0018 | [Use Supabase Realtime for the shopping list](./0018-realtime-shopping-list.md) | Accepted | 2026-12-30 |
| 0019 | [Daily web push digest via `pg_cron` and Edge Function](./0019-daily-web-push-digest.md) | Accepted | 2026-12-30 |
| 0020 | [Host the frontend on Cloudflare Pages instead of GitHub Pages](./0020-cloudflare-pages-hosting.md) | Accepted | 2026-12-30 |
| 0021 | [Separate staging/production environments and CI/CD workflow](./0021-environments-and-cicd.md) | Accepted | 2026-12-30 |
| 0022 | [Nightly database backup with `supabase db dump` and `age` encryption](./0022-nightly-database-backup.md) | Superseded by [0036](./0036-backup-scope.md) | 2026-12-30 |
| 0023 | [Multi-layer testing strategy (Vitest, Playwright, pgTAP)](./0023-testing-strategy.md) | Accepted | 2026-12-30 |
| 0024 | [Runtime error monitoring with Sentry free tier](./0024-sentry-error-monitoring.md) | Accepted | 2026-12-30 |
| 0025 | [Require an own domain before family rollout](./0025-own-domain-required.md) | Accepted | 2026-12-30 |
| 0026 | [JavaScript package manager (`pnpm`)](./0026-package-manager.md) | Accepted | 2026-12-30 |
| 0027 | [Single-app repository layout instead of a monorepo](./0027-single-app-layout.md) | Accepted | 2026-12-30 |
| 0028 | [Lint and format tooling (ESLint + Prettier)](./0028-lint-and-format-tooling.md) | Accepted | 2026-12-30 |
| 0029 | [Pin Node.js LTS version for development and CI](./0029-nodejs-version.md) | Accepted | 2026-12-30 |
| 0030 | [Finalize product name Kho Nhà and domain `khonha.app`](./0030-product-name-and-domain.md) | Superseded by [0042](./0042-english-technical-name-homestock.md) | 2026-12-30 |
| 0031 | [No private items in v1.0](./0031-no-private-items-in-v1.md) | Accepted | 2026-12-30 |
| 0032 | [Household-scoped `UNIQUE` constraints](./0032-household-scoped-unique-constraints.md) | Accepted | 2026-12-30 |
| 0033 | [`admin` permissions, concurrency locking, and invite rate limiting in Postgres](./0033-admin-permissions-and-invite-limits.md) | Accepted | 2026-12-30 |
| 0034 | [Protect sensitive `items` columns with column-level GRANTs](./0034-items-column-grants.md) | Accepted | 2026-12-30 |
| 0035 | [Detailed rules for stock, shopping, snapshots, and notifications](./0035-stock-shopping-notification-rules.md) | Accepted | 2026-12-30 |
| 0036 | [Nightly database backup scope to Cloudflare R2](./0036-backup-scope.md) | Accepted | 2026-12-30 |
| 0037 | [Household and account deletion mechanism](./0037-account-and-household-deletion.md) | Accepted | 2026-12-30 |
| 0038 | [v1.0 scope cuts (`avatar_path` and multi-currency)](./0038-v1-scope-cuts.md) | Accepted | 2026-12-30 |
| 0039 | [Persistent browser storage for the pending-sync queue](./0039-persistent-browser-storage.md) | Accepted | 2026-12-30 |
| 0040 | [Roles of the 5 UI skills and v1.0 design principles](./0040-ui-skill-roles-and-design-principles.md) | Accepted | 2026-12-30 |
| 0041 | [Use English for developer artifacts](./0041-english-for-developer-artifacts.md) | Accepted | 2026-12-30 |
| 0042 | [Adopt English technical name `homestock`](./0042-english-technical-name-homestock.md) | Accepted | 2026-12-30 |
| 0043 | [Cloud-only development and verification](./0043-cloud-only-development-and-verification.md) | Accepted | 2026-12-30 |
| 0044 | [Offline queue drop rules and device-local sign-out](./0044-offline-queue-drop-rules-and-local-sign-out.md) | Accepted | 2026-12-31 |
| 0045 | [Upgrade Vitest to 5.1.2 for secure unit testing](./0045-upgrade-vitest.md) | Accepted | 2027-01-01 |
| 0046 | [Self-hosted typography and layout-matched loading skeletons](./0046-self-hosted-typography-and-layout-skeletons.md) | Accepted | 2027-01-01 |
| 0047 | [Lighthouse CI gate for production builds](./0047-lighthouse-ci-gate.md) | Accepted | 2027-01-01 |
| 0048 | [Native dialog element for modal views](./0048-native-dialog-for-modals.md) | Accepted | 2027-01-01 |

## How to add a new ADR

1. Copy [0000-template.md](./0000-template.md) to `NNNN-kebab-case-english.md` using the next number in the table above.
2. Fill in all required sections; set the initial status to `Proposed` (or `Accepted` if the decision is already final).
3. If superseding an older ADR, do **not** rewrite the old ADR's content. Create a new ADR and change the old ADR's `Status` line to `Superseded by NNNN` with a link.
4. Update the table in this file and update [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md) if the ADR is still `Proposed`.
