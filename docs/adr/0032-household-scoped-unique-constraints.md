# 0032. Scope `UNIQUE` constraints by household

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

[ADR 0004](./0004-multi-household-tenancy-and-rls.md) kept 3 exceptions to the rule that indexes lead with `household_id`. The security review flagged that global `stock_movements.client_op_id UNIQUE` risks cross-household leakage if queried before checking `has_role()` ([SEC-01](../reviews/2026-12-30-supabase-security-review.md#sec-01)), and `shopping_list_items` used `UNIQUE (item_id)` without leading with `household_id` ([SEC-11](../reviews/2026-12-30-supabase-security-review.md#sec-11)). In addition, archived items (`archived_at IS NOT NULL`) could block re-adding the same `barcode`.

## Decision

Standardize `UNIQUE` constraints to household scope:

1. **`stock_movements`:** replace global unique with `UNIQUE (household_id, client_op_id)`. Every `stock_*` RPC calls `private.has_role(p_household_id, 'member')` before looking up `(household_id, client_op_id)`; if found, return the prior result.
2. **`shopping_list_items`:** use a partial unique index `UNIQUE (household_id, item_id) WHERE status = 'open'`.
3. **`items`:** use a partial unique index `UNIQUE (household_id, barcode) WHERE barcode IS NOT NULL AND archived_at IS NULL` so archiving an old item does not block re-adding the same barcode.
4. **Narrow index exceptions:** only two indexes remain without a leading `household_id`: `household_invites.token_hash` and `push_subscriptions.endpoint`.

```sql
ALTER TABLE public.stock_movements
  ADD CONSTRAINT stock_movements_hh_client_op_key
  UNIQUE (household_id, client_op_id);

CREATE UNIQUE INDEX shopping_list_items_hh_item_open_key
  ON public.shopping_list_items (household_id, item_id)
  WHERE status = 'open';

CREATE UNIQUE INDEX items_hh_barcode_active_key
  ON public.items (household_id, barcode)
  WHERE barcode IS NOT NULL AND archived_at IS NULL;
```

## Considered options

### Option A: Lead with `household_id` and filter `archived_at IS NULL` for barcodes (selected)
- **Pros:** removes the IDOR risk from colliding `client_op_id` values across households, matches multi-tenancy conventions, supports `household_id`-scoped queries directly, and avoids stuck barcodes after archiving.
- **Cons:** requires updating constraint definitions and corresponding pgTAP tests in M2/M3 migrations.

### Option B: Keep global `UNIQUE (client_op_id)` and `UNIQUE (item_id)`
- **Pros:** no change from the initial draft.
- **Cons:** retains cross-household leak risk if a stock function forgets to filter `household_id`, and keeps an unnecessary exception to ADR 0004.

## Consequences

- **Positive:** strict idempotency isolation across households, index exception list narrowed to the 2 required cases, and barcodes reusable after archiving old items.
- **Negative:** every `stock_*` RPC and `client_op_id` lookup must always pass and filter by `household_id`.
- **Risks:** restoring two archived items that share a `barcode` is not yet guarded; if item restore is added, check for unique conflicts before clearing `archived_at`.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 7)
- Review report: [SEC-01](../reviews/2026-12-30-supabase-security-review.md#sec-01), [SEC-11](../reviews/2026-12-30-supabase-security-review.md#sec-11)
- Supplements: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md), [0005-database-conventions.md](./0005-database-conventions.md), [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md), [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
