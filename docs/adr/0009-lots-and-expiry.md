# 0009. Manage lots and expiry dates (including period after opening)

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Many household items (baby formula, cosmetics, medicine) have both a printed expiry date and a period after opening (PAO: for example, baby formula 21 days, mascara 90 days). Other items (toilet paper, dish soap) do not need expiry tracking. Maintaining two separate code paths (lot-tracked vs. non-lot) would force every purchase, consume, and adjust function to branch.

## Decision

Use a single lot model in `stock_lots`:

- **Always use lots:** all stock quantities live in `stock_lots`, even for items without expiry tracking (in which case `expiry_date` and `effective_expiry` are `NULL`). The UI hides lot details when `items.track_expiry = false` so users are not overwhelmed.
- **Effective expiry (`effective_expiry`):** always the earlier of the printed expiry date and the post-opening expiry date:
  `effective_expiry = min(expiry_date, opened_at + pao_days)` (considering only non-`NULL` components).
- **Split lot on Open one (UI: "Mở 1 cái"):** when opening 1 package from an unopened lot of 3, `stock_open` splits it into an unopened lot of 2 (`opened_at = NULL`) and an opened lot of 1 (`opened_at` = time opened, with `effective_expiry` recomputed).
- **Deduction order when tapping −:**
  1. Opened lots first (`opened_at IS NOT NULL`).
  2. Next, lots with the earliest `effective_expiry` (`NULL` sorted last).
  3. Finally, lots with the earliest `purchased_at` (FIFO).
- **Expiry reminder index:** create a partial index `(household_id, effective_expiry) WHERE quantity > 0`.

## Considered options

### Option A: Always use `stock_lots` for every item (selected)
- **Pros:** stock logic follows a single code path; uniformly records price, brand, size, and store per purchase; enabling `track_expiry` later requires no data migration.
- **Cons:** creates a lot row even for simple items without expiry dates.

### Option B: Create lots only when `track_expiry = true`
- **Pros:** fewer rows in `stock_lots`.
- **Cons:** `stock_purchase`, `stock_consume`, `stock_adjust`, `stock_undo`, and price reports would all need two branches, increasing bug risk.

### Option C: Store `expiry_date` directly on `items`
- **Pros:** no lot table needed.
- **Cons:** cannot track multiple bottles bought at different times with different expiry dates or the state "1 bottle opened, 2 bottles unopened".

## Consequences

- **Positive:** accurately computes "opened past expiry" (UI: "đã mở quá hạn dùng") and "expiring soon" (UI: "sắp hết hạn") alerts, and enforces sensible consumption order (FEFO/FIFO).
- **Negative:** item detail and inventory UIs must hide lot controls when `track_expiry` is disabled.
- **Risks:** the spec did not yet define whether editing `items.pao_days` recomputes `effective_expiry` for already-opened lots or applies only to future openings. To be resolved in M2 (see [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)).

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 1, 2, 5, 7)
- Stock changes via Postgres functions: [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md)
- Web Push notifications: [0019-daily-web-push-digest.md](./0019-daily-web-push-digest.md)
- Extended by: [ADR 0035](./0035-stock-shopping-notification-rules.md)

## Implementation notes

Added from [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- When computing `effective_expiry`, convert `opened_at` (`timestamptz`) to the household timezone (`(opened_at AT TIME ZONE h.timezone)::date + pao_days`) before taking `LEAST` with `expiry_date` to avoid a 1-day drift from UTC servers ([DB-03](../reviews/2026-12-30-supabase-security-review.md#db-03)).
- The expiry reminder partial index can be narrowed to `(household_id, effective_expiry) WHERE quantity > 0 AND effective_expiry IS NOT NULL` ([PERF-01](../reviews/2026-12-30-supabase-security-review.md#perf-01)).
