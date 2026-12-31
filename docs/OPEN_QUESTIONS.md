# Open questions and pending decisions

All prior product questions, `Proposed` ADRs, and technical details were resolved on `2026-12-30`. The full record lives in [DECISIONS.md](./DECISIONS.md).

## 1. Resolved

| Former topic | Resolution | Reference |
|---|---|---|
| Product name and domain | Display name **Kho Nhà** (app content); technical name `homestock`; buy `homestock.app` via Cloudflare Registrar (staging `staging.homestock.app`), fallback `homestock.me` via Student Pack if year-2 renewal pricing is acceptable, then another English name. | [ADR 0042](./adr/0042-english-technical-name-homestock.md), D-079, D-080 |
| Private items (v1.0) | Excluded from v1.0; the household is the trust boundary, roommates create separate households, no placeholder columns added. | [ADR 0031](./adr/0031-no-private-items-in-v1.md), D-004 |
| Package manager (0026) | `pnpm` + `pnpm-lock.yaml`, pinned via `packageManager` (Corepack). | [ADR 0026](./adr/0026-package-manager.md), D-014 |
| Repo layout (0027) | Single app (`src/`, `supabase/`, `tests/`, `docs/`), no monorepo. | [ADR 0027](./adr/0027-single-app-layout.md), D-013 |
| Lint and format (0028) | ESLint flat config + Prettier. | [ADR 0028](./adr/0028-lint-and-format-tooling.md), D-016 |
| Node.js version (0029) | Pin the Active LTS at M0 kickoff (expected Node 26; fallback Node 24 LTS) in `.nvmrc`, `engines.node`, and GitHub Actions. | [ADR 0029](./adr/0029-nodejs-version.md), D-015 |
| `notification_log` dedup key | `UNIQUE (user_id, kind, ref_id)`; `sent_on` is informational only. Expiry alerts use the lot id; low-stock alerts use the auto row id in `shopping_list_items`. | [ADR 0035](./adr/0035-stock-shopping-notification-rules.md), D-035 |
| `admin` permissions for invites and members | `admin` may only invite, change roles for, and remove `member`/`viewer`. Only `owner` manages `admin`; no `owner` invites. | [ADR 0033](./adr/0033-admin-permissions-and-invite-limits.md), D-047 |
| Invite rate limit enforcement | Enforced in Postgres inside `invite_accept` (`invite_attempts` table, > 10 failed attempts/hour per `user_id`), locking the invite row `FOR UPDATE`. | [ADR 0033](./adr/0033-admin-permissions-and-invite-limits.md), D-047 |
| Protecting `items.quantity` and `version` | `REVOKE UPDATE`, then `GRANT UPDATE` only on the 15 allowed columns; a trigger increments `version` and sets `updated_at`; the client checks `eq('version', v)`. | [ADR 0034](./adr/0034-items-column-grants.md), D-043 |
| `barcode` uniqueness on archived items | `UNIQUE (household_id, barcode) WHERE barcode IS NOT NULL AND archived_at IS NULL`. | [ADR 0032](./adr/0032-household-scoped-unique-constraints.md), D-029 |
| Changing `items.pao_days` | Applies only to future opens; already-opened lots keep their existing `effective_expiry` (`date` in the household timezone). | [ADR 0035](./adr/0035-stock-shopping-notification-rules.md), D-027 |
| Auto shopping list rules | `CHECK (restock_to IS NULL OR restock_to > min_quantity)`; target = `coalesce(restock_to, min_quantity + 1)`; only `source = 'auto'` rows are auto-removed. | [ADR 0035](./adr/0035-stock-shopping-notification-rules.md), D-032 |
| Linking `purchases` in shopping mode | The client generates `purchase_id` (UUID) and sends it with each `stock_purchase`; the first call upserts; statistics use `total_paid` if present, else the sum of `unit_price * quantity`. | [ADR 0035](./adr/0035-stock-shopping-notification-rules.md), D-033 |
| `get_household_snapshot` payload | Non-archived items, lots with `quantity > 0`, all categories/locations/persons/stores (including archived), `open` shopping list items, household info and the caller's role; excludes `stock_movements`. | [ADR 0035](./adr/0035-stock-shopping-notification-rules.md), D-034 |
| Currencies other than VND | Keep `households.currency` defaulting to `'VND'`, support only VND in v1.0, and do not allow changing it in settings. | [ADR 0038](./adr/0038-v1-scope-cuts.md), D-010 |
| Account and household deletion ([DB-02](./reviews/2026-12-30-supabase-security-review.md#db-02)) | Household deletion sets `deleted_at` (30-day restore window, then `pg_cron` hard-deletes, including photos). Account deletion deletes `auth.users` via an Edge Function; personal tables cascade, history columns use `ON DELETE SET NULL`. | [ADR 0037](./adr/0037-account-and-household-deletion.md), D-040 |
| `client_op_id` unique scope ([SEC-01](./reviews/2026-12-30-supabase-security-review.md#sec-01)) | `UNIQUE (household_id, client_op_id)`. | [ADR 0032](./adr/0032-household-scoped-unique-constraints.md), D-029 |
| Backup scope ([SEC-06](./reviews/2026-12-30-supabase-security-review.md#sec-06)) | Cloudflare R2 only (artifact option dropped), 3-file dump (roles, schema, data with `--data-only --use-copy`, including `auth`), encrypted with `age`, retain 30 daily + 12 monthly; Storage images are not backed up in v1.0. | [ADR 0036](./adr/0036-backup-scope.md), D-069 |
| Partial unique `shopping_list_items` ([SEC-11](./reviews/2026-12-30-supabase-security-review.md#sec-11)) | `UNIQUE (household_id, item_id) WHERE status = 'open'`; call `navigator.storage.persist()` and warn about operations queued > 24 hours. | [ADR 0032](./adr/0032-household-scoped-unique-constraints.md), [ADR 0039](./adr/0039-persistent-browser-storage.md), D-029, D-054 |
| v1.0 scope cuts ([SIMP-01](./reviews/2026-12-30-supabase-security-review.md#simp-01)) | Drop `profiles.avatar_path`; back up only to Cloudflare R2; support only VND. | [ADR 0038](./adr/0038-v1-scope-cuts.md), [ADR 0036](./adr/0036-backup-scope.md), D-009, D-010, D-069 |

## 2. Still open

No design decisions remain open. Only user actions and milestone verification checks remain.

### User actions
- Check availability and buy `homestock.app` via Cloudflare Registrar (fallback `homestock.me` via GitHub Student Pack if year-2 renewal pricing is acceptable, then another English name recorded in a new ADR). This is needed before custom domain DNS cutover for Resend and Google OAuth production keys ([ADR 0042](./adr/0042-english-technical-name-homestock.md)).
- Private GitHub remote `https://github.com/huyvubui1609/homestock.git` has been connected and is active on branch `main` ([DECISIONS.md](./DECISIONS.md#9-workflow-skills-subagents-language-git)).

### Milestone verification checks (Completed)
- **M0 (Completed):** Node 24/26 LTS, Vite, Supabase CLI, Playwright WebKit/Chromium, and Cloudflare Pages verified in GitHub Actions CI ([ADR 0029](./adr/0029-nodejs-version.md)).
- **M0 (Completed):** `private.has_role()` executed for `authenticated` with pgTAP test suite passing 100% in CI ([SEC-03](./reviews/2026-12-30-supabase-security-review.md#sec-03)).
- **M0 (Completed):** UI design system token hierarchy established in `tokens.css` with Inter & Be Vietnam Pro typography and mobile-first responsiveness ([ADR 0040](./adr/0040-ui-skill-roles-and-design-principles.md)).
- **M1/M2/M3/M4/M5 (Completed):** Auth flows, multi-household isolation, inventory mutations, offline sync queue with replay, realtime shopping list, web push reminders, spending analytics, and security hardening verified in CI and live on `https://homestock-7gx.pages.dev`.
- **Periodic/Operational:** Re-confirm the exact `supabase db dump` flags (`roles`, `schema`, `data` including `auth`) against the current Supabase CLI docs and rehearse a restore quarterly ([ADR 0036](./adr/0036-backup-scope.md)).
