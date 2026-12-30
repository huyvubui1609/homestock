# 0019. Daily web push digest via `pg_cron` and Edge Function

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Users want reminders for expiring, expired, and low-stock items without being interrupted by scattered notifications all day. Timezone and delivery hour are per-household settings (`households.timezone` defaults to `Asia/Ho_Chi_Minh`, `digest_hour` defaults to `8`), while enabling/disabling each notification type is a per-person, per-household preference.

## Decision

Send notifications as a **once-daily digest** over Web Push:

- **Scheduling and delivery:** use `pg_cron` to trigger a Supabase Edge Function that finds households at their local `digest_hour`, bundles items needing attention, and sends web push notifications to registered devices.
- **Device subscriptions:** store in `push_subscriptions` keyed by `user_id` (`endpoint UNIQUE`, `p256dh`, `auth`, `user_agent`, `last_used_at`).
- **Personal preferences:** `notification_prefs(user_id, household_id, expiry_soon, expired, low_stock, expiry_days_before DEFAULT 7)` lets each member toggle notification types per household.
- **Deduplication:** `notification_log(id, household_id, user_id, kind, ref_id, sent_on)` with a `UNIQUE` constraint prevents repeat reminders.
- **iOS limit:** request notification permission only after the user installs the PWA to the Home Screen (requires iOS 16.4 or later).

## Considered options

### Option A: Daily web push digest via `pg_cron` + Edge Function (selected)
- **Pros:** low noise, runs entirely inside Supabase, supports per-household timezones and per-member/household preferences, zero daily email cost.
- **Cons:** on iOS, works only for Home Screen PWAs (iOS 16.4+); expired subscriptions (HTTP 410/404 from the push service) and VAPID keys must be managed.

### Option B: Immediate push on every event
- **Pros:** alerts immediately when a threshold is crossed.
- **Cons:** easily spams users during stock counts or consecutive deductions.

### Option C: Daily reminder emails (Resend)
- **Pros:** avoids the iOS 16.4+ and Home Screen install requirements.
- **Cons:** quickly burns through Resend's 100 emails/day free limit as users grow, and email fits daily chore reminders worse than push.

## Consequences

- **Positive:** household members receive one concise summary each morning at their chosen hour without duplicate alerts.
- **Negative:** the `UNIQUE` key on `notification_log` must be finalized before M4 (the spec states "each lot is reminded only once per milestone" while the schema has a `sent_on` column: including `sent_on` in the unique constraint would allow daily repeats).
- **Risks:** VAPID keys must live in Supabase Edge Function secrets and never be committed to the repo; browser resets or cleared data expire endpoints, which must be cleaned up.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 4, 5, 7)
- PWA and iOS limits: [0002-build-as-pwa.md](./0002-build-as-pwa.md)
- PWA bundling (`injectManifest`): [0015-pwa-inject-manifest.md](./0015-pwa-inject-manifest.md)
- Supplemented by: [ADR 0035](./0035-stock-shopping-notification-rules.md)

## Implementation notes

Added from [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Invoke the Edge Function from `pg_cron` via `pg_net` (`net.http_post`), reading `project_url` and the secret key from **Supabase Vault** (`vault.decrypted_secrets`); never hardcode keys in SQL ([SEC-07](../reviews/2026-12-30-supabase-security-review.md#sec-07)).
- Run the cron job hourly (`0 * * * *`, UTC) and filter households with `EXTRACT(HOUR FROM (now() AT TIME ZONE h.timezone)) = h.digest_hour`; authenticate the caller at the top of the Edge Function; periodically prune `cron.job_run_details`; re-check `household_members` membership before sending.
- Add the reverse index `notification_prefs(household_id, user_id)` for digest queries ([PERF-01](../reviews/2026-12-30-supabase-security-review.md#perf-01)).
