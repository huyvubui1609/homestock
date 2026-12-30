# 0038. v1.0 scope cuts (`avatar_path` and multi-currency)

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The review highlighted two details not needed in v1.0 ([SIMP-01](../reviews/2026-12-30-supabase-security-review.md#simp-01)): `profiles.avatar_path` has no avatar upload screen (while [ADR 0017](./0017-product-images.md) only designs a bucket for item photos), and multi-currency formatting/conversion beyond VND is unnecessary when the target users are families in Vietnam. The backup-destination portion of SIMP-01 is decided separately in [ADR 0036](./0036-backup-scope.md).

## Decision

1. **Drop `profiles.avatar_path`:** do not create this column in the v1.0 schema and do not create a separate avatar bucket. The UI shows initials on a colored background for each user.
2. **VND only in v1.0:**
   - Keep `households.currency` (`CHAR(3)`, default `'VND'`) per [ADR 0005](./0005-database-conventions.md) so expanding later stays cheap.
   - Do not allow changing currency in household settings (remove the currency selector from household settings and step 1 of the create-household wizard).
   - Format amounts using the standard browser API: `Intl.NumberFormat('vi-VN', { style: 'currency', currency })`.

## Considered options

### Option A: Drop `avatar_path`, keep `currency = 'VND'` column but lock it in UI (selected)
- **Pros:** avoids dead columns, extra buckets, and unused Storage policies; skips building a multi-currency exponent map in v1.0 while keeping a cheap hook in the schema.
- **Cons:** adding avatars or non-VND currencies later will require a migration/policy and an exponent map.

### Option B: Keep `profiles.avatar_path` and support currency selection in v1.0
- **Pros:** avoids later schema or UI additions.
- **Cons:** widens scope to avatar bucket/policies, compression/upload flows, and decimal formatting logic not needed in v1.0.

## Consequences

- **Positive:** simpler schema, Storage policies, household settings, and tests across M0–M4.
- **Negative:** no currency switching or avatar uploads in v1.0.
- **Risks:** negligible. Keep the `BIGINT` minor-units convention from [ADR 0005](./0005-database-conventions.md) so future multi-currency support does not require changing money column types.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 3, 4, 7)
- Review report: [SIMP-01](../reviews/2026-12-30-supabase-security-review.md#simp-01)
- Database conventions: [0005-database-conventions.md](./0005-database-conventions.md)
- Single backup destination (remaining part of SIMP-01): [0036-backup-scope.md](./0036-backup-scope.md)
