# 0037. Household and account deletion mechanism

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

`PRODUCT_SPEC.md` section 3 and [ADR 0004](./0004-multi-household-tenancy-and-rls.md) define `owner` household-deletion rights and account-deletion rules, but did not specify the grace period before hard deletion or foreign-key behavior when deleting `auth.users` ([DB-02](../reviews/2026-12-30-supabase-security-review.md#db-02)). Wrong `ON DELETE` rules cause FK errors on account deletion or wipe shared household stock history.

## Decision

1. **Household deletion (`households`):**
   - Set `households.deleted_at = now()`; the household disappears immediately for all members (because `private.has_role()` filters `deleted_at IS NULL`).
   - The `owner` can restore the household within **30 days**.
   - A daily `pg_cron` job hard-deletes households past 30 days since `deleted_at` (cascading all household rows) and deletes the `{household_id}/` image folder in Storage.
2. **Account deletion (`auth.users`):**
   - Executed via an **Edge Function** using `service_role`, after checking the `owner` rule in `PRODUCT_SPEC.md` section 3 (if the user is `owner` of a household with other members, require ownership transfer first; if the user is the sole member, delete the household as well).
   - Personal tables (`profiles`, `household_members`, `push_subscriptions`, `notification_prefs`) use `ON DELETE CASCADE` on `auth.users`.
   - History/audit columns (`created_by`, `added_by`, `resolved_by`) and `persons.linked_user_id` use `ON DELETE SET NULL`. Stock history stays intact and the UI displays "Former member" (UI: "Thành viên đã rời") when the actor column is `NULL`.

## Considered options

### Option A: 30-day soft-delete for households + `SET NULL` for history on account deletion (selected)
- **Pros:** protects against accidental household deletion with a 30-day restore window; cleans up expired data automatically; account deletion avoids FK errors and preserves shared movement and receipt history for remaining members.
- **Cons:** requires a daily `pg_cron` cleanup job plus deleting Storage image folders (not removed by SQL cascade).

### Option B: Hard-delete households immediately
- **Pros:** no 30-day state or cleanup job needed.
- **Cons:** one accidental tap by the owner permanently destroys all data with no undo.

### Option C: `ON DELETE CASCADE` or `RESTRICT` on audit columns
- **Pros:** simple default FK behavior.
- **Cons:** `RESTRICT` blocks account deletion; `CASCADE` wipes stock movement history and receipts for the entire family.

## Consequences

- **Positive:** clear deletion flow, preserved shared stock history, and Storage image cleanup on permanent household deletion.
- **Negative:** requires thorough testing of all 3 paths (delete/restore household, >30-day cleanup job, account deletion with and without `owner` role).
- **Risks:** deleting `auth.users` does not immediately invalidate active JWT access tokens; the Edge Function must revoke sessions before deleting the user.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 3, 7)
- Review report: [DB-02](../reviews/2026-12-30-supabase-security-review.md#db-02)
- Supplements: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md), [0005-database-conventions.md](./0005-database-conventions.md)
- Image storage: [0017-product-images.md](./0017-product-images.md)
