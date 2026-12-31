# Architecture overview

This document summarizes the components, main data flows, and trust boundaries of **Kho Nhà** v1.0. Detailed rationale for each decision lives in the [ADR index](./adr/README.md).

## 1. Core components

- **PWA Client** ([ADR 0002](./adr/0002-build-as-pwa.md), [ADR 0014](./adr/0014-frontend-stack.md)): React + Vite + strict TypeScript app using TanStack Router/Query, React Hook Form + Zod, `shadcn/ui`, and `i18next`. Persists read caches and the mutation queue in IndexedDB. Scans barcodes via `barcode-detector` ([ADR 0016](./adr/0016-barcode-scanning.md)) and compresses images to WebP on-device ([ADR 0017](./adr/0017-product-images.md)).
- **Service Worker** ([ADR 0015](./adr/0015-pwa-inject-manifest.md)): built with `vite-plugin-pwa` in `injectManifest` mode, using Workbox to precache the app shell and handle `push` / `notificationclick` events.
- **Cloudflare Pages** ([ADR 0020](./adr/0020-cloudflare-pages-hosting.md)): serves static assets with native SPA fallback and security/cache HTTP headers via `_headers`.
- **Supabase** ([ADR 0003](./adr/0003-use-supabase-backend.md)): single backend comprising PostgreSQL + RLS ([ADR 0004](./adr/0004-multi-household-tenancy-and-rls.md)) + atomic stock RPCs ([ADR 0010](./adr/0010-stock-changes-via-postgres-functions.md)), Auth (OTP + Google, [ADR 0012](./adr/0012-otp-and-google-auth.md)), private Storage for photos, and Realtime for `shopping_list_items` ([ADR 0018](./adr/0018-realtime-shopping-list.md)).
- **`pg_cron` and Edge Functions** ([ADR 0019](./adr/0019-daily-web-push-digest.md)): `pg_cron` triggers an Edge Function on a schedule to send web push digests to households currently at their local `digest_hour`.
- **Resend SMTP** ([ADR 0012](./adr/0012-otp-and-google-auth.md), [ADR 0025](./adr/0025-own-domain-required.md)): sends 6-digit OTP sign-in emails from a verified custom domain.
- **Sentry** ([ADR 0024](./adr/0024-sentry-error-monitoring.md)): collects frontend runtime errors (scrubbing URLs containing invite tokens).
- **GitHub Actions + Backups** ([ADR 0021](./adr/0021-environments-and-cicd.md), [ADR 0036](./adr/0036-backup-scope.md)): CI/CD, migrations, and nightly backups (3 files: roles, schema, and data including `auth`, encrypted with `age`, stored only in Cloudflare R2; Storage image files are not backed up in v1.0).

## 2. Architecture diagram

```mermaid
flowchart LR
  subgraph Device["User device"]
    UI["PWA Client (React + TanStack Query)"]
    SW["Service Worker (Workbox + Push)"]
    IDB["IndexedDB (cache + queue)"]
    UI <--> IDB
    UI <--> SW
  end

  CF["Cloudflare Pages (static + _headers)"]
  Sentry["Sentry (runtime errors)"]
  PushSvc["Push Service (FCM / APNs)"]

  subgraph Supabase["Supabase (staging / production)"]
    Auth["Auth (OTP 6-digit / Google)"]
    DB["Postgres + RLS + RPC stock_*"]
    Storage["Storage private (WebP ~100 KB)"]
    RT["Realtime (shopping_list_items)"]
    Cron["pg_cron"]
    EF["Edge Functions"]
    Cron --> EF
    EF --> DB
  end

  Resend["Resend SMTP"]
  R2["Cloudflare R2 (age-encrypted dumps)"]
  GHA["GitHub Actions (CI/CD + nightly backup)"]

  UI --> CF
  UI --> Sentry
  UI <--> Auth
  UI <--> DB
  UI <--> Storage
  UI <--> RT
  Auth --> Resend
  EF --> PushSvc
  PushSvc --> SW
  GHA --> DB
  GHA --> R2
  GHA --> CF
```

## 3. Main data flows

### 3.1. Stock mutations via RPC
1. The user taps **−**, **+**, Open, Discard, Adjust, or Undo in the UI.
2. The client generates a `client_op_id` (UUID), updates the UI optimistically, and calls the corresponding Postgres function (`stock_consume`, `stock_purchase`, `stock_open`, `stock_discard`, `stock_adjust`, `stock_undo`).
3. Inside a single transaction, the function checks `has_role()`, locks the item row (`FOR UPDATE`), deduplicates via household-scoped `client_op_id` ([ADR 0032](./adr/0032-household-scoped-unique-constraints.md)), updates `stock_lots`, inserts `stock_movements`, updates cached `items.quantity`, and syncs auto `shopping_list_items` ([ADR 0009](./adr/0009-lots-and-expiry.md), [ADR 0010](./adr/0010-stock-changes-via-postgres-functions.md)).
4. The client receives the result and updates the TanStack Query cache; other devices viewing the shopping list receive changes via Realtime ([ADR 0018](./adr/0018-realtime-shopping-list.md)).

Error text: Postgres functions and PostgREST return English messages. The client does not show them. `src/lib/error-messages.ts` maps the SQLSTATE code and known message fragments to i18n keys (`errors.*`), and unrecognized errors fall back to the calling screen's own message. Renaming a matched `RAISE EXCEPTION` message requires updating that helper and its test.

### 3.2. App launch and queue replay on weak networks
1. Launching offline: the Service Worker serves the app shell; TanStack Query renders cached data from IndexedDB.
2. While offline: new operations (including item creation with client-generated UUIDs and delta stock mutations) are written to the IndexedDB queue.
3. Back online: the app replays queued operations sequentially with their original `client_op_id`. Duplicate operations receive the prior result; over-consumption is clamped to `0` and reported to the user; item edit `version` mismatches report a conflict so the client reloads the latest version. A queued operation that the server rejects for good is dropped with a notice so the operations behind it still replay; network, session, and server-side errors keep it queued, and replay waits for a session before it sends anything.
4. The client then calls `get_household_snapshot` to refresh data in the background ([ADR 0011](./adr/0011-weak-network-strategy.md)).

### 3.3. Daily web push digest
1. `pg_cron` triggers the Edge Function on a schedule.
2. The Edge Function finds households currently at `digest_hour` in `households.timezone`.
3. For each household member, it reads `notification_prefs` and selects expiring/expired lots and low-stock items not yet recorded in `notification_log`.
4. It sends push payloads to devices in `push_subscriptions` and inserts into `notification_log` to prevent duplicates ([ADR 0019](./adr/0019-daily-web-push-digest.md)).

### 3.4. Joining a household via invite
1. An admin/owner creates an invite: the system generates a 32-byte random token, stores only its SHA-256 `token_hash` with `role`, `expires_at`, and `max_uses` in `household_invites`, and returns `https://<domain>/join/<token>`.
2. The invitee opens the link; if signed out, they complete OTP/Google auth first (keeping the token locally).
3. The client submits the token to the server; the server checks failed-attempt rate limits, hashes the token with SHA-256 to match `token_hash`, verifies expiry/uses/revocation, and inserts a row into `household_members` ([ADR 0013](./adr/0013-hashed-invite-tokens.md)).

## 4. Trust boundaries

| Boundary | Control |
|---|---|
| **Browser / Client ↔ Supabase** | Treat the client as untrusted. Enable RLS on every table and check roles via `has_role()` (`SECURITY DEFINER`, empty `search_path`). Clients cannot directly `UPDATE items.quantity` ([ADR 0004](./adr/0004-multi-household-tenancy-and-rls.md), [ADR 0010](./adr/0010-stock-changes-via-postgres-functions.md)). |
| **Client ↔ Storage** | Private bucket; policies verify membership using the `{household_id}/` path prefix ([ADR 0017](./adr/0017-product-images.md)). |
| **Invite URL / Browser ↔ Third parties** | `Referrer-Policy` and `CSP` in `_headers` ([ADR 0020](./adr/0020-cloudflare-pages-hosting.md)). Scrub `/join/<token>` paths before sending errors to Sentry ([ADR 0024](./adr/0024-sentry-error-monitoring.md)). |
| **CI/CD / Secrets ↔ Repo** | Never commit the `age` private key, VAPID private key, Resend API key, or Supabase service role key to the repo; keep them in GitHub/Supabase Secrets ([ADR 0021](./adr/0021-environments-and-cicd.md), [ADR 0036](./adr/0036-backup-scope.md)). |
| **Cross-household isolation** | All queries and Realtime subscriptions must isolate by `household_id`; the `(role × table × operation)` matrix is locked by pgTAP tests ([ADR 0023](./adr/0023-testing-strategy.md)). |
