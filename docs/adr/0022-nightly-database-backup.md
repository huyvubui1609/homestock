# 0022. Nightly database backups with `supabase db dump` and `age` encryption

- **Status:** Superseded by [0036](./0036-backup-scope.md)
- **Date:** 2026-12-30

## Context

The Supabase free plan **does not include automatic backups**. The Kho Nhà database holds the whole family's consumption history, receipts, expiry dates, and settings; losing data to a bad migration or accidental action is unacceptable.

## Decision

Set up a **nightly GitHub Actions** workflow:
1. Run `supabase db dump` to export production database data.
2. Encrypt the dump file with **`age`** (public key stored in secrets/config; private key kept outside the repo).
3. Store the encrypted backup in **Cloudflare R2** (10 GB free tier) or **GitHub Actions artifacts**.

At an estimated 1–2 MB/year/household, the 10 GB free R2 quota easily holds backup history for a very long time.

## Considered options

### Option A: `supabase db dump` + `age` encryption + Cloudflare R2/artifacts (selected)
- **Pros:** $0 cost, personal data is encrypted before leaving Supabase, no need to upgrade to Pro solely for backups.
- **Cons:** requires safeguarding the `age` private key and running periodic restore drills; no per-second point-in-time recovery (PITR) like paid plans.

### Option B: Upgrade to Supabase Pro upfront (~$25/month) for built-in backups
- **Pros:** managed automatically by Supabase.
- **Cons:** unnecessary recurring cost early on when only one family uses the app and data size is only a few MB.

### Option C: Store unencrypted plaintext dumps
- **Pros:** removes one encrypt/decrypt step.
- **Cons:** dump files contain emails, household details, shopping history, and `notification_log`; a leaked bucket or artifact exposes all user data.

## Consequences

- **Positive:** provides an independent encrypted nightly backup, reducing data-loss risk on the free plan.
- **Negative:** requires monitoring alerts when the nightly backup workflow fails and keeping the `age` decryption key outside the repo and CI.
- **Risks:** backups can fail silently or turn out unrestorable when needed. Mitigation: run a restore drill of a dump onto local/staging at least once before M5.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 7, 9, 10)
- Use Supabase as backend: [0003-use-supabase-backend.md](./0003-use-supabase-backend.md)

## Implementation notes

Added from [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- `supabase db dump` exports schema only by default (add `--data-only` and optionally `--use-copy` to export data), skips `auth`/`storage`/`realtime`, and does not include binary image files in Storage ([SEC-06](../reviews/2026-12-30-supabase-security-review.md#sec-06)). Declare `pg_cron` job definitions (without secrets) in SQL migrations.
- During the pre-M5 restore drill: verify `age` decryption using the key stored off the dev machine, compare row counts across main tables, and verify login flows after restore.
