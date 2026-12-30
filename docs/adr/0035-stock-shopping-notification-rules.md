# 0035. Detailed rules for stock, shopping, snapshot, and notifications

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

`OPEN_QUESTIONS.md` lists a set of edge-case rules for M2–M4: changing `pao_days`, calculating restock target quantity, dismissing shopping list entries, grouping `purchase_id`, contents of `get_household_snapshot`, the deduplication key for `notification_log`, and timezone handling when computing `effective_expiry` ([DB-03](../reviews/2026-12-30-supabase-security-review.md#db-03)). These must be finalized together so migrations and pgTAP tests stay consistent.

## Decision

1. **Changing `items.pao_days`:** applies only to subsequent openings. Already-open lots keep the `effective_expiry` computed when they were opened.
2. **Timezone for `effective_expiry` ([DB-03](../reviews/2026-12-30-supabase-security-review.md#db-03)):** `effective_expiry` is a `date` column calculated in the household's timezone (`households.timezone`), not UTC:
   `(p_opened_at AT TIME ZONE v_timezone)::date + v_pao_days`.
3. **Minimum threshold and restock target:** add `CHECK (restock_to IS NULL OR restock_to > min_quantity)`. Target level = `coalesce(restock_to, min_quantity + 1)`. Quantity to buy = target level − current quantity.
4. **Auto-dismiss from shopping list:** when stock is replenished, only rows with `source = 'auto'` transition automatically to `status = 'dismissed'`. Rows with `source = 'manual'` stay until the user checks them off or dismisses them.
5. **Shopping mode and `purchases`:** the client generates a `purchase_id` (`UUID`) when starting a shopping trip and sends it with every `stock_purchase` call. The first call creates the `purchases` row (upsert by `id`). `total_paid` is entered at the end and is optional. Spending stats use `total_paid` when present; otherwise they sum `unit_price * quantity`. If the two differ, keep both values and do not force them to match.
6. **Contents of `get_household_snapshot`:** returns non-archived items (`archived_at IS NULL`); lots with `quantity > 0`; all `categories`, `locations`, `persons`, and `stores` including archived ones (so historical references still display names); `shopping_list_items` with `status = 'open'`; household info; and the caller's role. Does not return `stock_movements`.
7. **Deduplication key on `notification_log`:** `UNIQUE (user_id, kind, ref_id)`. `sent_on` is for record-keeping only. For expiry alerts, `ref_id` is the lot ID. For low-stock alerts, `ref_id` is the `auto` row ID in `shopping_list_items`, so each new low-stock cycle triggers one reminder.

## Considered options

### Option A: Simple edge-case rules with immutable historical data (selected)
- **Pros:** never overwrites past `effective_expiry` values or manual shopping rows; keeps snapshots compact (~100–200 KB) without losing archived category/location names; avoids endless daily repeat notifications.
- **Cons:** spending stats tolerate discrepancies when users enter a receipt total that differs from the sum of unit prices.

### Option B: Recompute open lots, clear `manual` rows, or include `sent_on` in `notification_log` unique key
- **Pros:** avoids tying `ref_id` to each low-stock cycle.
- **Cons:** changing `pao_days` rewrites historical expiry dates; auto-removing `manual` rows surprises users who asked to buy extra; adding `sent_on` to the unique constraint turns the digest into daily nagging for the same item.

## Consequences

- **Positive:** removes ambiguity from edge cases before writing the schema, `stock_*` RPCs, `get_household_snapshot`, and the digest Edge Function.
- **Negative:** requires pgTAP tests for midnight timezone boundaries, the `restock_to` `CHECK` constraint, `purchases` upsert, and the `notification_log` key.
- **Risks:** when an `auto` row is `dismissed` and the item later drops below threshold again, create a new `auto` row (or issue a new ID) so low-stock notifications fire again for the new cycle.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 5, 7)
- Review report: [DB-03](../reviews/2026-12-30-supabase-security-review.md#db-03)
- Supplements: [0009-lots-and-expiry.md](./0009-lots-and-expiry.md), [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md), [0018-realtime-shopping-list.md](./0018-realtime-shopping-list.md), [0019-daily-web-push-digest.md](./0019-daily-web-push-digest.md)
