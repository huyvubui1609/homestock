# 0036. Nightly database backup scope to Cloudflare R2

- **Status:** Accepted
- **Date:** 2026-12-30
- **Supersedes:** [ADR 0022](./0022-nightly-database-backup.md)

## Context

[ADR 0022](./0022-nightly-database-backup.md) did not decide firmly between Cloudflare R2 and GitHub Actions artifacts, and did not address that `supabase db dump` exports schema only by default, omits `auth` schema data, and excludes binary image files in Storage ([SEC-06](../reviews/2026-12-30-supabase-security-review.md#sec-06)). We need a single storage destination and a clear dump/restore procedure.

## Decision

Set up a nightly GitHub Actions workflow:

1. **Single destination: Cloudflare R2** (free tier). Drop GitHub Actions artifacts because short retention makes them unsuitable for long-term backups.
2. **Dump 3 files nightly** following the [Supabase Backup & Restore CLI guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore):
   - Roles: `supabase db dump --db-url "$DB_URL" -f roles.sql --role-only`
   - Schema: `supabase db dump --db-url "$DB_URL" -f schema.sql`
   - Data (including `auth` schema data to preserve accounts): `supabase db dump --db-url "$DB_URL" -f data.sql --data-only --use-copy`
   - CLI-version-specific flags (`--db-url` vs `--remote`, exclusions `-x "storage.buckets_vectors" -x "storage.vector_indexes"`, and confirming complete `auth` export) will be **verified in M5** during the first restore drill.
3. **Encryption:** encrypt with **`age`** before uploading to R2. Store the public key in config/secrets; keep the decryption key outside the repo and CI.
4. **Retention policy:** keep **30 daily** and **12 monthly** backups.
5. **Do not back up Storage image files in v1.0:** item photos can be retaken, so losing them is acceptable. Tracked as `// shortcut: v1.0 does not back up binary files in Supabase Storage, revisit after v1.0 or when photos become hard to retake`.
6. **Restore drill:** restore into local Supabase once in **M5**, then quarterly. Record drill results in `docs/`.

## Considered options

### Option A: Cloudflare R2 + 3-file dump with `auth` + `age` encryption + skip images (selected)
- **Pros:** $0 cost, long-term retention matching 30 daily / 12 monthly, preserves `auth.users` so foreign keys from `profiles`/`household_members` stay intact, lightweight automation.
- **Cons:** does not preserve WebP images if Storage is lost; no per-second PITR like paid plans.

### Option B: Store backups in GitHub Actions artifacts
- **Pros:** no R2 bucket setup required.
- **Cons:** short retention period, unsuitable as long-term backup storage.

### Option C: Sync the Storage image bucket to R2 in v1.0
- **Pros:** recovers item photos after a failure.
- **Cons:** adds sync jobs, S3 credentials/tokens, and storage tracking for replaceable household item photos.

## Consequences

- **Positive:** one clear backup destination, complete roles/schema/data (including `auth`), and a scheduled restore drill cadence.
- **Negative:** the `age` private key must be stored safely and nightly job failures must be monitored.
- **Risks:** Storage images are not backed up in v1.0; dumps contain sensitive `auth` data so `age` encryption before leaving the CI runner is mandatory. Also declare `pg_cron` job definitions (without secrets) in SQL migrations.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 9, 10)
- Review report: [SEC-06](../reviews/2026-12-30-supabase-security-review.md#sec-06), [SIMP-01](../reviews/2026-12-30-supabase-security-review.md#simp-01)
- Supersedes: [0022-nightly-database-backup.md](./0022-nightly-database-backup.md)
- Image storage: [0017-product-images.md](./0017-product-images.md)
