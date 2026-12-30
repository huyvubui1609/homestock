# 0034. Protect sensitive `items` columns with column-level GRANTs

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

[ADR 0010](./0010-stock-changes-via-postgres-functions.md) forbids clients from editing `items.quantity` directly, and [ADR 0011](./0011-weak-network-strategy.md) requires optimistic concurrency on the `version` column. However, the technical mechanism to stop `authenticated` from modifying `quantity`, `version`, `household_id`, `id`, or `created_*` via PostgREST was not yet specified ([SEC-03](../reviews/2026-12-30-supabase-security-review.md#sec-03)).

## Decision

Apply **column-level `GRANT UPDATE`** paired with a trigger and client-side `version` check:

1. Revoke table-wide `UPDATE` on `public.items` from `authenticated`, then grant `UPDATE` only on editable item metadata columns.
2. Do not grant update privileges on `quantity`, `version`, `household_id`, `id`, or `created_*` columns.
3. Add a `BEFORE UPDATE` trigger on `public.items` to increment `version = OLD.version + 1` and set `updated_at = now()`.
4. When editing item details, the client filters with `.eq('id', id).eq('version', v)`. If zero rows are updated, show "Someone just edited this item" (UI: "Có người vừa sửa món này") and reload the latest version.

```sql
REVOKE UPDATE ON public.items FROM authenticated;

GRANT UPDATE (
  name, brand, size_value, size_unit, unit_label,
  category_id, location_id, min_quantity, restock_to,
  track_expiry, pao_days, barcode, image_path, note, archived_at
) ON public.items TO authenticated;
```

## Considered options

### Option A: Column-level `GRANT UPDATE` + `version` trigger (selected)
- **Pros:** uses standard PostgreSQL privileges directly; blocks `quantity`, `version`, `household_id`, `id`, and `created_*` at the DB layer; keeps item metadata updates concise via Supabase JS without writing a large CRUD RPC.
- **Cons:** whenever a new client-editable column is added to `items`, remember to add it to `GRANT UPDATE`.

### Option B: Block all direct `UPDATE` on `items` and force RPCs
- **Pros:** centralizes all update logic in PL/pgSQL.
- **Cons:** adds extra RPCs just to update simple metadata fields and duplicates validation already handled by Zod and DB constraints.

## Consequences

- **Positive:** no client can tamper with `quantity`, `version`, or move an item to another household by changing `household_id`; concurrent edit conflicts are detected via `version`.
- **Negative:** pgTAP tests must verify that updating forbidden columns fails with permission denied, and `GRANT` must stay in sync when adding editable columns on `items`.
- **Risks:** `UPDATE ... WHERE id = ... AND version = ...` matching zero rows does not throw a SQL error; the client must check the returned row count (using `.select()` and checking for an empty result).

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 6, 7)
- Review report: [SEC-03](../reviews/2026-12-30-supabase-security-review.md#sec-03)
- Clarifies: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md), [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md), [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
