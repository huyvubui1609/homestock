# 0010. Change stock only through atomic Postgres functions

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

A single stock operation (purchase, consume, open, discard, adjust, undo) must update multiple tables together: `stock_lots`, `stock_movements`, `items.quantity`, and auto-added entries in `shopping_list_items`. If the client fires separate HTTP requests through PostgREST, a flaky network or two people tapping at once will desynchronize lot totals from `items.quantity`, drop history entries, or duplicate movements.

## Decision

Forbid clients from mutating stock directly. Every stock change must go through 6 PostgreSQL functions:
- `stock_purchase` (receive stock, create a lot, optionally link `purchase_id`)
- `stock_consume` (deduct following the lot priority order in ADR 0009)
- `stock_open` (split a lot and set `opened_at`)
- `stock_discard` (remove damaged or expired packages)
- `stock_adjust` (reconcile against the actual physical count)
- `stock_undo` (undo a previous movement)

Execution rules inside each function:
1. Check the caller's role at the top of the function via `has_role()`.
2. Lock the item row with `SELECT ... FOR UPDATE` to serialize concurrent operations on the same item.
3. Check idempotency via `client_op_id` (`UUID UNIQUE` on `stock_movements`); if it already exists, return the previous result.
4. Update `stock_lots`, append a row to the `stock_movements` ledger, update the cached `items.quantity` (= sum of lots), and add or clear auto entries in `shopping_list_items` in **one transaction**.

Related data rules:
- **`items.quantity` is a read cache only:** clients may not `UPDATE` this column (locked via column grants/RLS; writable only by stock functions).
- **Undo never deletes history:** `stock_undo` appends a reversing movement (`type = 'undo'`, `reverts_id` pointing to the original movement) instead of running `DELETE` on the old row.
- **Prices live on lots (`stock_lots.unit_price`):** price belongs to each purchase, so price history and spending stats read from `stock_lots` (paired with `purchases.total_paid` for actual receipt totals).

## Considered options

### Option A: Atomic Postgres functions + `stock_movements` ledger (selected)
- **Pros:** strict ACID guarantees, prevents race conditions with `FOR UPDATE`, preserves full history via reversing undos, and reduces round trips on weak networks.
- **Cons:** stock business logic is written in PL/pgSQL, needs thorough pgTAP tests, and can be harder to debug than TypeScript if functions are not well structured.

### Option B: Direct client writes via PostgREST / Supabase JS
- **Pros:** all logic stays in TypeScript.
- **Cons:** cannot bundle multiple tables into one transaction, cannot lock rows with `FOR UPDATE`, easily drifts `items.quantity`, and cannot prevent clients from tampering with stock counts.

### Option C: Write only `stock_movements` and `SUM` on every read (no `items.quantity` cache)
- **Pros:** cache can never drift.
- **Cons:** must sum on every inventory list query and low-stock alert; unnecessary when Postgres functions already keep the cache consistent in the same transaction.

## Consequences

- **Positive:** `items.quantity` always matches the sum of `stock_lots.quantity`; every change traces back to the actor and timestamp; provides the data needed for run-out prediction after v1.0.
- **Negative:** specific edge cases still need rules in M2/M3 (revoking direct `UPDATE` grants on `items.quantity`, grouping `purchase_id` in shopping mode, behavior when `restock_to` is null or less than `min_quantity`).
- **Risks:** `FOR UPDATE` locks per item so contention is low at household scale, but multi-item functions must lock rows in a fixed order to avoid deadlocks.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 5, 6, 7)
- Multi-tenancy and RLS: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md)
- Lots and expiry: [0009-lots-and-expiry.md](./0009-lots-and-expiry.md)
- Weak-network strategy: [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
- Extended by: [ADR 0032](./0032-household-scoped-unique-constraints.md), [ADR 0034](./0034-items-column-grants.md), [ADR 0035](./0035-stock-shopping-notification-rules.md)

## Implementation notes

Added from [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Revoke `EXECUTE` on all `stock_*` functions from `PUBLIC, anon`; grant only to `authenticated`, and always call `private.has_role()` before looking up `client_op_id` ([SEC-03](../reviews/2026-12-30-supabase-security-review.md#sec-03)).
- Add a partial unique index `UNIQUE (household_id, reverts_id) WHERE reverts_id IS NOT NULL`, and block undoing an `undo` row or a lot without enough remaining quantity ([DB-01](../reviews/2026-12-30-supabase-security-review.md#db-01)).
- For multi-item RPCs (such as saving a shopping-trip receipt), always lock `items` with `ORDER BY id FOR UPDATE` and keep transactions short ([DB-04](../reviews/2026-12-30-supabase-security-review.md#db-04)).
- Add sign `CHECK` constraints on `stock_movements.delta` per `type`, and `>= 0` checks on prices and thresholds ([DB-06](../reviews/2026-12-30-supabase-security-review.md#db-06)).
