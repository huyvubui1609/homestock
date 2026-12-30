# 0005. Database design conventions

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The database must support two primary requirements: creating records on weak networks (cross-references between a newly created item and a lot purchased immediately after in the queue) and preserving movement and price history over time.

## Decision

Apply 4 consistent conventions to the PostgreSQL schema:

1. **UUID primary keys:** use `UUID` as the PK for business tables. This allows clients to generate UUIDs before sending them to the server (supporting queued item creation followed by stock purchases while offline).
2. **Audit columns:** core tables include `created_at`, `updated_at`, and `created_by`.
3. **Soft delete:** user-created records (`items`, `categories`, `locations`, `stores`, `persons`) are never hard-deleted with `DELETE`; they are marked with `archived_at` (and `households` uses `deleted_at`). This keeps `stock_movements`, price history, and past purchases from breaking foreign keys.
4. **Money as `BIGINT`:** all money columns (`stock_lots.unit_price`, `purchases.total_paid`) use `BIGINT` in the currency's minor units (VND has no decimals). Never use `FLOAT`/`DOUBLE`/`REAL` for money. Currency is stored on `households.currency` (`CHAR(3)`, default `'VND'`).

## Considered options

### Option A: UUID + audit columns + `archived_at` + `BIGINT` (selected)
- **Pros:** IDs can be generated on-device offline, record counts are not leaked, history stays intact when retiring items or categories, and money never suffers rounding errors.
- **Cons:** UUIDs take more bytes than sequential integers and do not sort chronologically; soft deletes require default queries to filter `archived_at is null`.

### Option B: Auto-incrementing `BIGSERIAL` / `INTEGER` PKs
- **Pros:** smaller indexes and easier to read when debugging.
- **Cons:** clients cannot know the ID ahead of time when creating an item offline, so they cannot queue a follow-up purchase right after creating the item.

### Option C: Hard delete (`DELETE ... CASCADE`)
- **Pros:** smaller tables and no need to filter `archived_at is null`.
- **Cons:** destroys movement history and skews spending statistics from previous months.

### Option D: `FLOAT` / `DOUBLE PRECISION` for money
- **Pros:** native decimal handling in JS.
- **Cons:** floating-point errors when summing purchases and monthly/category statistics.

## Consequences

- **Positive:** consistent tables that prevent offline reference failures and financial rounding bugs from day one.
- **Negative:** partial unique indexes need care (for example, `barcode` on archived items), and snapshots and list queries must remember to filter `archived_at is null`.
- **Risks:** when supporting currencies other than VND (with decimal fractions such as USD), a mapping table or helper function for decimal places is needed to format `BIGINT` minor units properly.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 7)
- Weak-network strategy: [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
- Stock changes and lot pricing: [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md)
- Extended by: [ADR 0032](./0032-household-scoped-unique-constraints.md), [ADR 0037](./0037-account-and-household-deletion.md), [ADR 0038](./0038-v1-scope-cuts.md)
