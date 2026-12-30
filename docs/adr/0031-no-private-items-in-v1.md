# 0031. Do not support private items in v1.0

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

`PRODUCT_SPEC.md` left open whether v1.0 needs "private items visible only to one person" (for example, a roommate scenario). Supporting this in v1.0 would change the RLS model on `items`, `stock_lots`, `stock_movements`, `item_persons`, `get_household_snapshot`, shopping lists, and spending stats.

## Decision

- **Do not support private items in v1.0.**
- **A household (`households`) is the sole trust boundary:** every member in a household sees every item in that household.
- **Roommate scenario:** users create a separate household for personal items; one account can belong to multiple households (per [ADR 0004](./0004-multi-household-tenancy-and-rls.md)).
- **Do not add placeholder columns** (such as `owner_user_id` or `visibility`) to the v1.0 schema under YAGNI. If truly needed after v1.0, write a new ADR and a separate migration.

## Considered options

### Option A: Keep household as the trust boundary, no placeholder columns (selected)
- **Pros:** keeps RLS, snapshots, shopping lists, stats, and the pgTAP test matrix simple; reuses existing multi-household membership.
- **Cons:** roommates who want separate personal items must switch between two households.

### Option B: Add a private scope/owner column in v1.0
- **Pros:** separates personal items within a single household.
- **Cons:** adds complexity to every RLS policy, `stock_*` function, expiry alert, spending stat, and pgTAP test when the primary v1.0 target is families.

### Option C: Add an unused `visibility` column ahead of time
- **Pros:** avoids one `ALTER TABLE` migration if implemented later.
- **Cons:** violates YAGNI and leaves a dead column that confuses queries and policies.

## Consequences

- **Positive:** tighter M2 scope and pgTAP suite with no per-item authorization branches inside a household.
- **Negative:** does not directly cover roommates sharing one household.
- **Risks:** negligible for v1.0; adding private items later will require a new ADR and a full review of RLS policies, snapshots, and notifications.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 2, 3, 11)
- Multi-household model and RLS: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md)
