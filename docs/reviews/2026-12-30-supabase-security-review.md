# Database and Security Design Review (Supabase)

- **Date:** 2026-12-30
- **Scope:** Kho Nhà design docs at commit `912e741` (no source code, migrations, or Supabase project exist yet).
- **Documents reviewed:** `AGENTS.md`, `docs/PRODUCT_SPEC.md` (sections 3, 4, 6, 7, 8, 9), `docs/ARCHITECTURE.md`, `docs/GLOSSARY.md`, `docs/OPEN_QUESTIONS.md`, and ADRs `0001`, `0003`, `0004`, `0005`, `0007`, `0009`, `0010`, `0011`, `0012`, `0013`, `0017`, `0018`, `0019`, `0020`, `0021`, `0022`, `0023`, `0024`.
- **Assumed load:** A few hundred households, ~300 items and a few thousand movements per year per household (~1–2 MB/year/household), 2–6 members per household acting concurrently while shopping on weak networks.
- **Skills applied:** `supabase`, `supabase-postgres-best-practices`, `supabase-security-audit`, `security-audit` (guidance mode), `ponytail-review`.

> **Resolution update (2026-12-30):** All findings are resolved in [DECISIONS.md](../DECISIONS.md): SEC-01 and the unique constraint part of SEC-11 per D-029 ([ADR 0032](../adr/0032-household-scoped-unique-constraints.md)); SEC-06 per D-069 ([ADR 0036](../adr/0036-backup-scope.md)); DB-02 per D-040 ([ADR 0037](../adr/0037-account-and-household-deletion.md)); DB-03 per D-027 ([ADR 0035](../adr/0035-stock-shopping-notification-rules.md)); the iOS part of SEC-11 per D-054 ([ADR 0039](../adr/0039-persistent-browser-storage.md)); SIMP-01 per D-009, D-010, and D-069 ([ADR 0038](../adr/0038-v1-scope-cuts.md), [ADR 0036](../adr/0036-backup-scope.md)); the remaining findings (SEC-02 through SEC-05, SEC-07 through SEC-10, DB-01, DB-04 through DB-06, PERF-01, PERF-02) are accepted as implementation guidance (D-023, D-031, D-036 through D-039, D-042, D-045, D-047 through D-051, D-056).

## Handling classification

- **(a)** Factual error or inconsistency across docs -> fix directly right away.
- **(b)** Implementation detail inside an `Accepted` ADR's decision -> add a short `Implementation notes` section to that ADR (without changing the decision).
- **(c)** Change to an `Accepted` decision or a product decision -> do **not** edit the old ADR (per [ADR 0001](../adr/0001-record-architecture-decisions.md)); record it in [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md) and link back here.

## Findings summary

| ID | Severity | One-line summary | Class |
|---|---|---|---|
| [SEC-01](#sec-01) | Must fix | Global `client_op_id UNIQUE` risks cross-household leaks and UUID collisions | (c) |
| [SEC-02](#sec-02) | Must fix | Missing composite FKs `(household_id, id)` on `item_persons` and referencing tables | (b) |
| [SEC-03](#sec-03) | Must fix | Harden `has_role()`, `SECURITY DEFINER` RPCs, `GRANT`/`REVOKE`, and RLS policy patterns | (b) |
| [SEC-04](#sec-04) | Must fix | Storage bucket missing file type/size limits, path regex check, and `UPDATE` policy for upsert | (b) |
| [SEC-05](#sec-05) | Must fix | Race condition on `use_count`/`max_uses`, rate-limit bypass risk, and missing invite role `CHECK` | (b) |
| [SEC-06](#sec-06) | Must fix | Default `supabase db dump` exports schema only, omitting `auth`/`storage` and image files | (a), (c) |
| [SEC-07](#sec-07) | Must fix | Missing `pg_net` + Supabase Vault details and caller auth for the digest Edge Function | (b) |
| [DB-01](#db-01) | Must fix | `stock_movements.reverts_id` lacks `UNIQUE` to prevent double undo and edge rules for `stock_undo` | (b) |
| [DB-02](#db-02) | Must fix | Deleting `auth.users` can hit FK errors or wipe household stock history if `ON DELETE` is wrong | (b) |
| [SEC-08](#sec-08) | Should fix | Realtime `postgres_changes` does not enforce RLS on `DELETE` events | (b) |
| [SEC-09](#sec-09) | Should fix | Missing OAuth redirect allow-list rules, scoped CI PAT, and OTP resend cooldown | (b) |
| [SEC-10](#sec-10) | Should fix | `profiles` policy and `last_household_id` must balance member name display with household isolation | (b) |
| [DB-03](#db-03) | Should fix | `effective_expiry = opened_at + pao_days` can shift by 1 day if computed using UTC date | (b) |
| [DB-04](#db-04) | Should fix | Lock ordering for multi-item ops, `notification_prefs` PK, and index exception note | (a), (b) |
| [PERF-01](#perf-01) | Should fix | Missing indexes on FK columns and reverse indexes for `has_role` / digest | (b) |
| [SEC-11](#sec-11) | Should fix | Partial unique index on `shopping_list_items` and iOS IndexedDB eviction risk | (b), (c) |
| [SIMP-01](#simp-01) | Should fix | A few v1.0 details are not needed yet (`avatar_path`, dual backup destinations, multi-currency) | (c) |
| [PERF-02](#perf-02) | Nice to have | Vietnamese diacritic-insensitive search should be normalized client-side instead of installing `unaccent` | (b) |
| [DB-05](#db-05) | Nice to have | Note UUIDv4 vs UUIDv7 choice if `stock_movements` grows large | (b) |
| [DB-06](#db-06) | Nice to have | Add `CHECK` constraints for `delta` sign, price `>= 0`, and `FORCE ROW LEVEL SECURITY` | (b) |

---

## Must fix

<a id="sec-01"></a>
### SEC-01. Global `client_op_id UNIQUE` risks cross-household leaks

- **Severity:** Must fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 7, `stock_movements`), [ADR 0004](../adr/0004-multi-household-tenancy-and-rls.md), [ADR 0010](../adr/0010-stock-changes-via-postgres-functions.md), [ADR 0011](../adr/0011-weak-network-strategy.md).
- **Issue:** `stock_movements.client_op_id` is globally `UNIQUE`. If a `stock_*` function looks up `client_op_id` before calling `has_role()` or omits filtering by `household_id`, a member of household B sending a UUID from household A could read household A's movement result (IDOR). It is also unspecified how to reconstruct the original response on replay (especially for `clamp-to-zero`).
- **Recommendation:** Change the constraint to `UNIQUE (household_id, client_op_id)` and always call `has_role(p_household_id, 'member')` before checking `client_op_id`. Define the replay payload clearly (for example, read the existing `stock_movements` row plus a `result_snapshot JSONB` column if needed to reproduce the exact clamp-to-zero notice).

```sql
ALTER TABLE public.stock_movements
  ADD CONSTRAINT stock_movements_hh_client_op_key
  UNIQUE (household_id, client_op_id);
```

- **Class:** **(c)** Changes an exception recorded in ADR 0004 (`Accepted`). Added to [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md).
- **Source:** `supabase-security-audit` (Tenant Isolation & IDOR); `supabase-postgres-best-practices/references/query-composite-indexes.md`.

<a id="sec-02"></a>
### SEC-02. Missing cross-household integrity (composite FKs) for `item_persons` and referencing tables

- **Severity:** Must fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 7: `item_persons`, `items`, `stock_lots`, `stock_movements`, `purchases`, `shopping_list_items`, `categories`, `persons`, `notification_prefs`).
- **Issue:** Single-column foreign keys (`item_id REFERENCES items(id)`, `person_id REFERENCES persons(id)`) do not prevent linking a row in household A to a row in household B if a client or buggy RPC passes the wrong UUID. Relations with the same risk include: `items.category_id`, `items.location_id`, `categories.parent_id`, `stock_lots.item_id`/`store_id`/`purchase_id`, `stock_movements.item_id`/`lot_id`/`reverts_id`, `purchases.store_id`, `shopping_list_items.item_id`, `persons.linked_user_id`, and `notification_prefs`.
- **Recommendation:** Add `UNIQUE (household_id, id)` on parent tables and use composite FKs for every same-household relation. For `persons.linked_user_id` and `notification_prefs`, reference `(household_id, user_id)` on `household_members(household_id, user_id)` (Postgres 15+ supports `ON DELETE SET NULL (linked_user_id)`).

```sql
ALTER TABLE public.items ADD CONSTRAINT items_hh_id_key UNIQUE (household_id, id);
ALTER TABLE public.persons ADD CONSTRAINT persons_hh_id_key UNIQUE (household_id, id);

ALTER TABLE public.item_persons
  ADD CONSTRAINT item_persons_item_fk
    FOREIGN KEY (household_id, item_id) REFERENCES public.items (household_id, id),
  ADD CONSTRAINT item_persons_person_fk
    FOREIGN KEY (household_id, person_id) REFERENCES public.persons (household_id, id);
```

- **Class:** **(b)** Data-integrity implementation detail within ADR 0004 and ADR 0005.
- **Source:** `supabase-security-audit` (Multi-Tenant Isolation); PostgreSQL docs on composite foreign keys and column-list `ON DELETE SET NULL`.

<a id="sec-03"></a>
### SEC-03. Harden `has_role()`, `SECURITY DEFINER` RPCs, `GRANT`/`REVOKE`, and RLS policy patterns

- **Severity:** Must fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 7 "Security"), [ADR 0004](../adr/0004-multi-household-tenancy-and-rls.md), [ADR 0010](../adr/0010-stock-changes-via-postgres-functions.md).
- **Issue:**
  1. Postgres grants `EXECUTE` to `PUBLIC` (including `anon` and `authenticated`) by default on every new function in `public`. Putting `has_role()` in `public` or forgetting `REVOKE` turns an internal helper into a public PostgREST endpoint.
  2. Calling `auth.uid()` or `has_role()` directly inside a policy causes Postgres to re-evaluate it per row.
  3. `auth.role()` is deprecated by Supabase (and does not block anonymous sign-ins); omitting `WITH CHECK` on `UPDATE` lets callers reassign `household_id`/`user_id` to another household or user; omitting a `SELECT` policy causes `UPDATE` to silently affect 0 rows.
  4. Locking down `items.quantity`, `items.version`, and `items.household_id` and blocking direct writes to `stock_lots`, `stock_movements`, `notification_log`, and `household_invites` are not yet specified.
  5. Checking `households.deleted_at IS NULL` in `has_role()` after soft-deleting a household is not yet specified.
- **Recommendation:**
  - Place `has_role()` in schema `private` (excluded from PostgREST `db_schemas`). Use `SECURITY DEFINER`, `SET search_path = ''`, fully qualify schema names, and wrap `(select auth.uid())`.
  - **Call privilege note:** `REVOKE EXECUTE ... FROM PUBLIC, anon`. `authenticated` still needs `GRANT USAGE ON SCHEMA private` and `GRANT EXECUTE ON FUNCTION private.has_role(...)` so Postgres can evaluate RLS policies (it still cannot be called directly via PostgREST `/rpc/...`). Verify with pgTAP in M0.
  - Every policy uses `TO authenticated`, wraps `(select private.has_role(household_id, '...'))`, and every `UPDATE` policy includes both `USING` and `WITH CHECK`.
  - Every `stock_*` RPC: `REVOKE EXECUTE FROM PUBLIC, anon; GRANT EXECUTE TO authenticated;`, and check `private.has_role()` on the first line. Prefer `SECURITY INVOKER` for `get_household_snapshot` so RLS isolates data directly.
  - Revoke direct writes on `stock_lots`, `stock_movements`, `notification_log`, and `household_invites`; grant `UPDATE` only on allowed columns of `items` (excluding `quantity`, `version`, `household_id`) or block all direct writes and route through RPCs.
  - Block `anon` from all household data and template tables (except any genuinely public flow).
  - If stats views are added later, always create them with `CREATE VIEW ... WITH (security_invoker = true)`.

```sql
CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.has_role(p_household_id uuid, p_min_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.household_members hm
    JOIN public.households h ON h.id = hm.household_id
    WHERE hm.household_id = p_household_id
      AND hm.user_id = (SELECT auth.uid())
      AND h.deleted_at IS NULL
      AND CASE hm.role
            WHEN 'owner' THEN 4
            WHEN 'admin' THEN 3
            WHEN 'member' THEN 2
            WHEN 'viewer' THEN 1
            ELSE 0
          END >= CASE p_min_role
                   WHEN 'owner' THEN 4
                   WHEN 'admin' THEN 3
                   WHEN 'member' THEN 2
                   WHEN 'viewer' THEN 1
                   ELSE 99
                 END
  );
$$;

REVOKE ALL ON FUNCTION private.has_role(uuid, text) FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, text) TO authenticated;
```

- **Class:** **(b)** Implementation detail within ADR 0004 and ADR 0010.
- **Source:** `supabase` skill (Security checklist: `auth.role()`, `TO authenticated`, `WITH CHECK`, `UPDATE` requires `SELECT`, `SECURITY DEFINER`, `security_invoker`); `supabase-postgres-best-practices/references/security-rls-performance.md`, `security-privileges.md`; `supabase-security-audit`.

<a id="sec-04"></a>
### SEC-04. Storage bucket missing file type/size limits, path validation, and upsert policy

- **Severity:** Must fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 5, 7), [ADR 0017](../adr/0017-product-images.md), [ARCHITECTURE.md](../ARCHITECTURE.md) (section 4).
- **Issue:**
  1. Leaving `file_size_limit` and `allowed_mime_types` unset on `storage.buckets` lets a malicious client bypass WebP compression and upload large files (quickly filling the 1 GB free tier) or `image/svg+xml` / HTML files.
  2. Overwriting `{household_id}/{item_id}.webp` (`upsert: true`) in Supabase Storage requires all three policies: `SELECT`, `INSERT`, and `UPDATE` (`USING` + `WITH CHECK`). Missing `UPDATE` fails with `42501`.
  3. Casting `(storage.foldername(name))[1]::uuid` without checking format first throws `22P02` on malformed paths, or allows nested folders / `..`.
- **Recommendation:** Configure the private bucket with server-side limits (for example `524288` bytes = 512 KB, generous headroom above the ~100 KB target, and `allowed_mime_types = ARRAY['image/webp']`). Validate the path with a regex before casting `::uuid`.

```sql
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('item-images', 'item-images', false, 524288, ARRAY['image/webp']);

CREATE POLICY item_images_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'item-images'
    AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
    AND (SELECT private.has_role((storage.foldername(name))[1]::uuid, 'viewer'))
  );

-- Create INSERT (WITH CHECK), UPDATE (USING + WITH CHECK) and DELETE policies for the 'member' role the same way.
```

- **Class:** **(b)** Implementation detail within ADR 0017.
- **Source:** `supabase` skill (Storage upsert requires `INSERT + SELECT + UPDATE`); `supabase-security-audit` (Storage Buckets); Supabase Storage docs.

<a id="sec-05"></a>
### SEC-05. Race condition on `use_count`/`max_uses`, rate-limit bypass risk, and missing invite role constraint

- **Severity:** Must fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 4, 7 `household_invites`), [ADR 0013](../adr/0013-hashed-invite-tokens.md).
- **Issue:**
  1. Checking `use_count < max_uses` and running a separate `UPDATE` allows exceeding `max_uses` when two people open the same link concurrently.
  2. Putting rate limiting only in an Edge Function while exposing the join RPC directly to `authenticated` lets attackers call PostgREST `/rpc/...` directly and bypass the rate limit.
  3. No DB constraint blocks invites with role `owner` (`CHECK (role IN ('admin', 'member', 'viewer'))`). Also, if the caller is already a member, `use_count` should not be incremented.
- **Recommendation:**
  - Use a 32-byte CSPRNG token encoded with base64url (no padding) so it is URL-safe.
  - Do not grant `SELECT` on `token_hash` to clients; only `admin`/`owner` view invite list metadata.
  - Inside the join function, execute a single atomic `UPDATE` checking `revoked_at`, `expires_at`, and `use_count < max_uses` (skip incrementing if the caller is already a member).
  - Enforce rate limiting at the single public entry point (either in a Postgres table before hashing/lookup if the RPC is exposed directly, or `REVOKE` the RPC from `authenticated` and call it only from an Edge Function using `service_role`).

```sql
ALTER TABLE public.household_invites
  ADD CONSTRAINT household_invites_role_check
  CHECK (role IN ('admin', 'member', 'viewer'));

-- Inside the join RPC (after the rate-limit check and the not-yet-a-member check):
UPDATE public.household_invites
SET use_count = use_count + 1
WHERE token_hash = p_token_hash
  AND revoked_at IS NULL
  AND expires_at > now()
  AND (max_uses IS NULL OR use_count < max_uses)
RETURNING household_id, role INTO v_household_id, v_role;
```

- **Class:** **(b)** Implementation detail within ADR 0013. Rate-limit placement and whether `admin` can issue `admin` invites remain tracked in [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md).
- **Source:** `supabase-postgres-best-practices/references/lock-deadlock-prevention.md`, `security-privileges.md`; `supabase-security-audit`.

<a id="sec-06"></a>
### SEC-06. Default `supabase db dump` exports schema only, omitting `auth`/`storage` and image files

- **Severity:** Must fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 9 "Supabase"), [ADR 0022](../adr/0022-nightly-database-backup.md).
- **Issue:** Per Supabase CLI and backup docs:
  1. `supabase db dump` exports only the **schema** of app tables by default; `--data-only` (and `--use-copy` if desired) is required to dump row data.
  2. By default the CLI skips Supabase-managed schemas (`auth`, `storage`, `realtime`). If production is lost and only `public` was dumped, all `auth.users` (UUIDs and emails) are gone, breaking foreign keys from `profiles` and `household_members`.
  3. Postgres dumps **never** include binary files in Storage (WebP images live in S3-backed object storage).
  4. `pg_cron` jobs and Vault secrets are not included in a `public` dump.
- **Recommendation:**
  - Document the real behavior of `supabase db dump` (already updated in [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) section 9).
  - Keep `pg_cron` definitions (without secrets) in SQL migrations.
  - Decide on product scope: whether to back up `auth` data (considering credential protection) and sync Storage images to R2, or accept image-loss risk in v1.0. The M5 restore drill must verify both login and row counts.
- **Class:** **(a)** for correcting the factual description in `PRODUCT_SPEC.md`; **(c)** for deciding backup scope of `auth` and Storage files (added to [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)).
- **Source:** Supabase CLI docs (`supabase db dump`) and Backup docs.

<a id="sec-07"></a>
### SEC-07. Missing `pg_net` + Supabase Vault details and caller auth for the digest Edge Function

- **Severity:** Must fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 8), [ADR 0019](../adr/0019-daily-web-push-digest.md), [ARCHITECTURE.md](../ARCHITECTURE.md) (sections 2, 3.3).
- **Issue:** The docs say "`pg_cron` triggers the Edge Function" without mentioning `pg_net` (`net.http_post`) or where keys live. Embedding the `service_role` key directly in `cron.schedule(...)` stores it in plaintext in `cron.job`, risking leaks via logs or dumps. Also, if the Edge Function does not authenticate its caller at startup, anyone hitting the public URL can trigger mass push notifications.
- **Recommendation:**
  - Store `project_url` and the secret key (or a dedicated cron secret) in **Supabase Vault** (`vault.decrypted_secrets`).
  - Store `VAPID_PRIVATE_KEY` in Supabase Edge Function secrets (`supabase secrets set`).
  - Run `pg_cron` hourly in UTC (`0 * * * *`) and have the Edge Function filter households where `EXTRACT(HOUR FROM (now() AT TIME ZONE h.timezone)) = h.digest_hour`. Before sending, re-verify the user is still in `household_members`.
  - Authenticate the caller (JWT/secret) using a constant-time comparison at the start of the Edge Function. Schedule periodic cleanup of `cron.job_run_details` to avoid bloating the 500 MB free tier.

```sql
SELECT cron.schedule(
  'daily-digest-hourly',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'project_url')
           || '/functions/v1/send-daily-digest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret')
    ),
    body := jsonb_build_object('triggered_at', now())
  );
  $$
);
```

- **Class:** **(b)** Implementation detail within ADR 0019.
- **Source:** Supabase docs ("Schedule Edge Functions" with `pg_cron`, `pg_net`, Vault); `supabase-security-audit` (Edge Functions).

<a id="db-01"></a>
### DB-01. `stock_movements.reverts_id` lacks a `UNIQUE` constraint to prevent double undo

- **Severity:** Must fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 7, `stock_movements`), [ADR 0010](../adr/0010-stock-changes-via-postgres-functions.md).
- **Issue:** `reverts_id` enables undo via a reversing movement, but has no unique index. Two `stock_undo` requests with different `client_op_id` values (from two devices or a network retry) could undo the same movement twice, corrupting `stock_lots` and `items.quantity`. Rules preventing undoing an `undo` row or handling insufficient lot quantity are also unspecified.
- **Recommendation:** Add a partial unique index on `(household_id, reverts_id)` and lock the `items` row `FOR UPDATE` before checking and inserting the `undo` row. Reject undoing `type = 'undo'` rows and reject (with a clear error) if undoing a `purchase` would push a lot below 0.

```sql
CREATE UNIQUE INDEX stock_movements_hh_reverts_key
  ON public.stock_movements (household_id, reverts_id)
  WHERE reverts_id IS NOT NULL;
```

- **Class:** **(b)** Implementation detail within ADR 0010.
- **Source:** `ponytail-review` (Scale: check-then-write race); `supabase-postgres-best-practices/references/query-partial-indexes.md`, `lock-deadlock-prevention.md`.

<a id="db-02"></a>
### DB-02. Deleting an account (`auth.users`) can fail FK checks or wipe household stock history

- **Severity:** Must fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 3, 7), [ADR 0004](../adr/0004-multi-household-tenancy-and-rls.md), [ADR 0005](../adr/0005-database-conventions.md).
- **Issue:** Audit columns (`created_by`, `added_by`, `resolved_by`) and `persons.linked_user_id` reference users. With the default `ON DELETE RESTRICT`/`NO ACTION`, deleting `auth.users` fails on FK violations. With `ON DELETE CASCADE`, deleting one member wipes the household's movements and purchases. Also, deleting a user in Supabase Auth does **not immediately invalidate** existing access-token JWTs.
- **Recommendation:**
  - Use `ON DELETE SET NULL` (nullable columns) for all history/audit columns (`created_by`, `added_by`, `resolved_by`, `persons.linked_user_id`).
  - Use `ON DELETE CASCADE` only for personal tables (`profiles`, `push_subscriptions`, `notification_prefs`, `household_members`).
  - Run account deletion in an Edge Function that checks `owner` status and revokes sessions (`signOut`/delete session) before deleting the user via Admin API (keep `JWT expiry` short if tighter bounds are needed).
- **Class:** **(b)** Implementation detail within ADR 0004 and ADR 0005 (linked to the account/household deletion item in [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)).
- **Source:** `supabase` skill ("Deleting a user does not invalidate existing access tokens"); `supabase-postgres-best-practices/references/schema-foreign-key-indexes.md`.

---

## Should fix

<a id="sec-08"></a>
### SEC-08. Realtime `postgres_changes` does not enforce RLS on `DELETE` events

- **Severity:** Should fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 5, 7 `shopping_list_items`), [ADR 0018](../adr/0018-realtime-shopping-list.md).
- **Issue:** Supabase Realtime enforces RLS on `INSERT` and `UPDATE`, but **not on `DELETE`**, because the deleted row is already gone so Postgres cannot evaluate policies (the payload carries only the primary key). Allowing hard `DELETE` on `shopping_list_items` could let subscribed clients receive deleted PKs from other households.
- **Recommendation:** Do not use hard `DELETE` on `shopping_list_items`. Revoke direct `DELETE` from `authenticated` and only set `status = 'dismissed' | 'bought'` via `UPDATE` (fully protected by RLS). Keeping `postgres_changes` is lean enough for v1.0; no need to switch to Broadcast yet.
- **Class:** **(b)** Implementation detail within ADR 0018.
- **Source:** Supabase Realtime docs (`postgres_changes` DELETE & RLS limitation).

<a id="sec-09"></a>
### SEC-09. Missing OAuth redirect allow-list config, scoped CI PAT, and OTP countdown

- **Severity:** Should fix
- **Affected docs:** [ADR 0012](../adr/0012-otp-and-google-auth.md), [ADR 0020](../adr/0020-cloudflare-pages-hosting.md), [ADR 0021](../adr/0021-environments-and-cicd.md).
- **Issue:**
  1. `Site URL` (exact URL, no wildcard) and `Redirect URLs allow-list` are not yet specified. A broad wildcard like `https://*.pages.dev/**` can open an open-redirect hole to any other Cloudflare Pages site.
  2. CI docs do not specify using a **scoped Personal Access Token** for `SUPABASE_ACCESS_TOKEN` (instead of a classic token from `supabase login`) or note that `SUPABASE_DB_PASSWORD` used by `supabase db push` / `db dump` is **not** constrained by PAT scopes.
  3. Default Supabase Auth OTP rate limits are 1 request/60 seconds per user and 30 requests/5 minutes per IP (adjustable via `rate_limit_otp` in Dashboard). Without a UI countdown, repeated taps hit HTTP 429.
- **Recommendation:** Register exact URLs for production/staging; use only a narrow wildcard like `https://*-<project>.pages.dev/**` for staging previews if needed. Separate GitHub Environments for `staging` and `production` (prod requires manual approval). Add a 60-second countdown on the resend-OTP button.
- **Class:** **(b)** Implementation detail within ADR 0012 and ADR 0021.
- **Source:** `supabase` skill (Scoped PATs & `SUPABASE_DB_PASSWORD`); Supabase Auth docs (Redirect URLs wildcards & Rate Limits).

<a id="sec-10"></a>
### SEC-10. `profiles` policy and `last_household_id`

- **Severity:** Should fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 7 `profiles`), [ADR 0004](../adr/0004-multi-household-tenancy-and-rls.md).
- **Issue:** `profiles` has no `household_id`. Restricting `SELECT` to `id = (select auth.uid())` hides co-members' names in the member list and movement history. Opening `SELECT` to all `authenticated` exposes every user in the system. Also, without validating `last_household_id` on `UPDATE`, a user could write another household's UUID.
- **Recommendation:** Allow `SELECT` on non-sensitive columns of self **or** anyone sharing at least one household (never store email/phone in this table). On `UPDATE`, allow editing only self and enforce `WITH CHECK (id = (select auth.uid()) AND (last_household_id IS NULL OR (select private.has_role(last_household_id, 'viewer'))))`.
- **Class:** **(b)** RLS implementation detail within ADR 0004.
- **Source:** `supabase` skill (`WITH CHECK`, `security_invoker`); `supabase-security-audit`.

<a id="db-03"></a>
### DB-03. Adding `pao_days` to `opened_at` can shift `effective_expiry` by 1 day due to UTC

- **Severity:** Should fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 7 `stock_lots`), [ADR 0009](../adr/0009-lots-and-expiry.md).
- **Issue:** `opened_at` is `timestamptz` while `expiry_date` is `date`. Adding days on a UTC server when a user in Vietnam (UTC+7) opens a carton at 01:00 AM causes `(opened_at::date)` to fall on the previous day, making the post-opening expiry 1 day too early.
- **Recommendation:** Inside `stock_open`, convert `opened_at` to the household's timezone before casting to `date`:

```sql
-- v_opened_date is a date in the household's timezone
v_opened_date := (p_opened_at AT TIME ZONE v_timezone)::date;
v_effective_expiry := LEAST(v_expiry_date, v_opened_date + v_pao_days);
-- Note: in Postgres, LEAST ignores NULL, which matches the ADR 0009 definition.
```

- **Class:** **(b)** Implementation detail within ADR 0009.
- **Source:** `ponytail-review` (Bug: timezone edge case); `supabase-postgres-best-practices/references/schema-data-types.md`.

<a id="db-04"></a>
### DB-04. Deadlock-free lock order for multi-item ops, `notification_prefs` PK, and index exceptions

- **Severity:** Should fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 5 "Shopping mode", section 7 "Common conventions" & `notification_prefs`), [ADR 0010](../adr/0010-stock-changes-via-postgres-functions.md).
- **Issue:**
  1. If a future RPC saves an entire multi-item shopping receipt in one transaction without locking rows in a consistent ID order, two users saving the same set of items in reverse order will deadlock.
  2. `PRODUCT_SPEC.md` section 7 does not explicitly state the primary key of `notification_prefs` (`PK (user_id, household_id)`).
  3. Section 7 "Common conventions" states "every household-owned table has `household_id` and an index leading with it" without mentioning the 3 technical exceptions recorded in ADR 0004.
- **Recommendation:** Any RPC touching multiple `items` rows must run `SELECT id FROM public.items WHERE id = ANY(p_item_ids) ORDER BY id FOR UPDATE` and keep transactions short (no external HTTP calls). Add `PK (user_id, household_id)` and the index exception note to `PRODUCT_SPEC.md`.
- **Class:** **(a)** for the PK and index exception note (fixed directly in [PRODUCT_SPEC.md](../PRODUCT_SPEC.md)); **(b)** for the `ORDER BY id` locking rule in ADR 0010.
- **Source:** `supabase-postgres-best-practices/references/lock-deadlock-prevention.md`, `lock-short-transactions.md`.

<a id="perf-01"></a>
### PERF-01. Missing FK column indexes and reverse indexes for `has_role` / digest

- **Severity:** Should fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 7), [ADR 0004](../adr/0004-multi-household-tenancy-and-rls.md), [ADR 0009](../adr/0009-lots-and-expiry.md).
- **Issue:** Postgres does not auto-index foreign keys. The current design mentions only `stock_lots(household_id, effective_expiry)` and `stock_movements(household_id, item_id, occurred_at desc)`. Missing FK indexes slow down JOINs, RLS checks, the daily digest, and `ON DELETE SET NULL`/`CASCADE` during account deletion.
- **Recommendation:** Include these required indexes in migrations:
  - `household_members(user_id, household_id)` (lookup households by user on switch and RLS)
  - `notification_prefs(household_id, user_id)` (digest scans by `household_id`)
  - `household_invites(household_id)`, `persons(household_id)`, `persons(linked_user_id) WHERE linked_user_id IS NOT NULL`
  - `categories(household_id, parent_id)`, `locations(household_id)`, `stores(household_id)`
  - `items(household_id, category_id)`, `items(household_id, location_id)` (consider partial `WHERE archived_at IS NULL`)
  - `item_persons(household_id, person_id)` (and `(household_id, item_id)` if not the PK)
  - `stock_lots(household_id, item_id)`, `stock_lots(household_id, store_id)`, `stock_lots(household_id, purchase_id)`
  - `stock_lots(household_id, effective_expiry) WHERE quantity > 0 AND effective_expiry IS NOT NULL` (narrows existing index)
  - `stock_movements(household_id, lot_id)`, `stock_movements(created_by) WHERE created_by IS NOT NULL`
  - `purchases(household_id, store_id)`, `shopping_list_items(household_id, item_id)`
  - `push_subscriptions(user_id)`, `notification_log(household_id, user_id)`, `profiles(last_household_id) WHERE last_household_id IS NOT NULL`
- **Class:** **(b)** Index implementation detail.
- **Source:** `supabase-postgres-best-practices/references/schema-foreign-key-indexes.md`, `query-partial-indexes.md`, `query-composite-indexes.md`.

<a id="sec-11"></a>
### SEC-11. Open index on `shopping_list_items` and iOS PWA storage eviction

- **Severity:** Should fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 7), [ADR 0004](../adr/0004-multi-household-tenancy-and-rls.md), [ADR 0011](../adr/0011-weak-network-strategy.md).
- **Issue:**
  1. `shopping_list_items` declares `unique (item_id) where status = 'open'`. Even though `item_id` is a globally unique UUID (no cross-household bug), leading with `household_id` matches the convention and directly serves household-scoped queries.
  2. On iOS, PWAs added to the Home Screen are exempt from Safari ITP's 7-day deletion rule, but WebKit can still evict `IndexedDB`/`localStorage` under storage pressure or when the user removes the icon.
- **Recommendation:**
  - Consider changing the partial unique index to `(household_id, item_id) WHERE status = 'open'` in M3.
  - Call `navigator.storage?.persist?.()` on the client and keep IndexedDB as a cache/queue, never the sole source of truth.
- **Class:** **(b)** for `navigator.storage.persist()`; **(c)** to remove the exception from ADR 0004 (recorded in [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)).
- **Source:** WebKit Storage Policy (standalone PWA exemption & storage pressure eviction); `supabase-postgres-best-practices/references/query-composite-indexes.md`.

<a id="simp-01"></a>
### SIMP-01. A few v1.0 details not needed yet (`avatar_path`, dual backup destinations, multi-currency)

- **Severity:** Should fix
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 5, 7, 9), [ADR 0022](../adr/0022-nightly-database-backup.md).
- **Issue:**
  1. `profiles.avatar_path`: section 5 has no avatar upload/edit screen, and ADR 0017 covers item images only. Keeping the column forces either an extra bucket/policy or an unused column.
  2. ADR 0022 lists two backup destinations ("Cloudflare R2 or GitHub Actions artifacts"). Artifacts have short retention and are unsuitable for long-term backups.
  3. Building decimal-place currency mappings beyond VND is unnecessary in v1.0 while serving Vietnamese households only.
- **Recommendation:** Defer `avatar_path` (drop from v1.0 schema or omit bucket); commit to **Cloudflare R2** only for nightly backups; keep `currency CHAR(3) DEFAULT 'VND'` (cheap to extend later) but defer multi-currency formatting until actually needed.
- **Class:** **(c)** v1.0 scope decision (recorded in [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md); ADR 0022 not edited directly).
- **Source:** `ponytail-review` (Lean / YAGNI).

---

## Nice to have

<a id="perf-02"></a>
### PERF-02. Handle Vietnamese diacritic-insensitive search client-side

- **Severity:** Nice to have
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 5, 7).
- **Issue:** Section 5 requires diacritic-insensitive search (`"dau goi"` -> `"Dầu gội"`), but section 7 does not state whether it runs in Postgres (`unaccent` + `pg_trgm`) or on the client. Installing extensions in `public` exposes extra functions through PostgREST.
- **Recommendation:** Since `get_household_snapshot` already loads all items (~100–200 KB) locally, normalize strings on the client using `normalize('NFD').replace(/[\u0300-\u036f]/g, '')` and map `đ`/`Đ` -> `d`/`D`. If a Postgres extension is ever needed later, always install it in the `extensions` schema.
- **Class:** **(b)** Implementation detail.
- **Source:** `supabase-security-audit` (Public Extension Schema); `ponytail-review` (Lean / stdlib).

<a id="db-05"></a>
### DB-05. UUIDv4 vs UUIDv7 if the history table grows large

- **Severity:** Nice to have
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 7), [ADR 0005](../adr/0005-database-conventions.md).
- **Issue:** Random UUIDv4 values fragment B-tree indexes on very large tables. At Kho Nhà's scale (1–2 MB/year/household) this is not an issue, so no extra extension or library is needed in v1.0.
- **Recommendation:** Keep UUIDv4 in v1.0; reconsider UUIDv7 only if `stock_movements` grows large (or when Supabase runs a Postgres version with built-in `uuidv7()`).
- **Class:** **(b)** Optional implementation note.
- **Source:** `supabase-postgres-best-practices/references/schema-primary-keys.md`.

<a id="db-06"></a>
### DB-06. Sign constraints for `stock_movements.delta`, non-negative prices, and `FORCE ROW LEVEL SECURITY`

- **Severity:** Nice to have
- **Affected docs:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 7), [ADR 0004](../adr/0004-multi-household-tenancy-and-rls.md), [ADR 0010](../adr/0010-stock-changes-via-postgres-functions.md).
- **Issue:** `CHECK` constraints are not yet listed for `delta` sign by `type` (`purchase > 0`, `consume`/`discard < 0`, `open = 0`), non-negative prices (`unit_price >= 0`, `total_paid >= 0`), and non-negative thresholds (`min_quantity >= 0`, `restock_to >= 0`). When writing migrations, remember Postgres does not support `ADD CONSTRAINT IF NOT EXISTS`.
- **Recommendation:** Add these `CHECK` constraints inside `CREATE TABLE` and enable `FORCE ROW LEVEL SECURITY` as defense in depth for roles without `BYPASSRLS`.
- **Class:** **(b)** Schema implementation detail.
- **Source:** `supabase-postgres-best-practices/references/schema-constraints.md`, `security-rls-basics.md`; `supabase-security-audit`.

---

## Appendix: Suggested permissions & RLS matrix for section 7 tables

| Table | `household_id` | SELECT | INSERT | UPDATE | DELETE | Key notes |
|---|---|---|---|---|---|---|
| `profiles` | No | self or same household | auth trigger | self (`WITH CHECK` `last_household_id`) | cascade from auth | No email/phone; defer `avatar_path` |
| `households` | PK `id` | `viewer` (not deleted) | create-household RPC | `admin` | none (`deleted_at` via `owner` RPC) | `has_role` filters `deleted_at IS NULL` |
| `household_members` | Yes | `viewer` | join/create RPC | role-change RPC | remove/leave RPC | Unique 1 `owner`/household; `admin` cannot touch `owner`/`admin` |
| `household_invites` | Yes | `admin` (hide `token_hash`) | create-invite RPC | revoke RPC | none | `CHECK (role IN ('admin','member','viewer'))` |
| `persons` | Yes | `viewer` | `admin` | `admin` (`archived_at`) | none | Composite FK `(household_id, linked_user_id)` |
| `category_templates` / `location_templates` / `item_templates` | No (shared) | `authenticated` | none | none | none | Seeded by migration |
| `categories` / `locations` / `stores` | Yes | `viewer` | `admin` | `admin` (`archived_at`) | none | Composite FK `categories(household_id, parent_id)` |
| `items` | Yes | `viewer` | `member` (or RPC) | `member` (allowed columns; lock `quantity`/`version`/`household_id`) | none (`archived_at`) | Composite FK `category_id`/`location_id` |
| `item_persons` | Yes | `viewer` | `member` | none | `member` (untag person) | Composite FK `item_id` and `person_id` |
| `stock_lots` | Yes | `viewer` | RPC `stock_*` only | RPC `stock_*` only | none | Partial index `quantity > 0 AND effective_expiry IS NOT NULL` |
| `stock_movements` | Yes | `viewer` | RPC `stock_*` only | none (immutable) | none (immutable) | `UNIQUE (household_id, client_op_id)` (see SEC-01) & `reverts_id` |
| `purchases` | Yes | `viewer` | RPC `stock_*` only | RPC only | none | `total_paid >= 0` |
| `shopping_list_items` | Yes | `viewer` | `member` | `member` (`status = 'dismissed'/'bought'`) | none (see SEC-08) | Realtime `postgres_changes` |
| `push_subscriptions` | No | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` | Edge Function (`service_role`) deletes on HTTP 404/410 |
| `notification_prefs` | Yes | `user_id = auth.uid()` and `viewer` | `user_id = auth.uid()` and `viewer` | `user_id = auth.uid()` and `viewer` | `user_id = auth.uid()` | `PK (user_id, household_id)` + FK `household_members` |
| `notification_log` | Yes | none (or `user_id = auth.uid()`) | `service_role` only | none | none | Finalize `UNIQUE` key in `OPEN_QUESTIONS.md` |

## Not yet verifiable

- No source code, SQL migrations, or local Supabase exist yet, so `supabase db advisors`, `pgTAP`, and real `EXPLAIN` plans have not been run.
- `EXECUTE` grant behavior on `private.has_role()` for `authenticated` combined with PostgREST `db_schemas` must be verified with pgTAP and real HTTP calls during M0 setup.
- Actual `JWT expiry`, `rate_limit_otp` settings, and `Redirect URLs` rules must be checked directly in the Dashboard when creating the `staging` and `production` projects.
