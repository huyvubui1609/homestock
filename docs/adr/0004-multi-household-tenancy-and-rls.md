# 0004. Multi-household tenancy and RLS authorization

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Kho Nhà serves one family first, but the architecture must be ready for multiple households sharing one database. One account may belong to multiple households (for example, the user's home and their grandparents' home). Any cross-household data leak is a severe bug.

## Decision

Apply row-level multi-tenancy on a shared PostgreSQL database:

- **Isolation key:** every household-owned table includes a `household_id` column and an index leading with `household_id` (except technical unique constraints such as `token_hash`, `client_op_id`, or `item_id` on open shopping list items).
- **Row Level Security (RLS):** enable RLS on every table. No table grants default access to clients.
- **Permission helper:** define `has_role(household_id, min_role)` with `SECURITY DEFINER` and an empty `search_path` (to prevent object-injection attacks via `search_path`). Every RLS policy and the top of every stock RPC calls this function.
- **4 roles in `household_members`:** `owner`, `admin`, `member`, `viewer`:
  - `viewer`: read inventory, history, and statistics.
  - `member`: add, edit, and archive items; purchase, consume, open, and discard stock; add and check off shopping list items.
  - `admin`: manage categories, locations, persons, and stores; create and revoke invites; change roles (except `owner` and other `admin` users) and remove members (except `owner`); edit household name, currency, and timezone.
  - `owner`: full access, including transferring ownership and deleting the household.
- **Membership rules:**
  - Each household has exactly one `owner`, enforced by a unique index on `household_members` for the `owner` role.
  - An `admin` cannot change the role of the `owner` or another `admin`; only the `owner` can.
  - Any member may leave a household voluntarily, except the `owner`, who must transfer ownership or delete the household first.
  - Account deletion: if the user is the `owner` of a household with other members, they must transfer ownership first; if they are the sole member, the household is deleted as well.

## Considered options

### Option A: Shared tables with `household_id` + RLS + `has_role()` (selected)
- **Pros:** simple operations, a single migration set, natural support for one account in multiple households, and direct cross-household testing with pgTAP.
- **Cons:** every new table and index must include `household_id` and policies; policy mistakes can expose data if tests are missing.

### Option B: Separate schema or database per household
- **Pros:** stronger physical or logical isolation.
- **Cons:** does not fit the Supabase free plan, complicates running migrations across hundreds of households, makes switching between households harder, and complicates cross-household analytics later.

### Option C: Enforce permissions on the client or only in Edge Functions
- **Pros:** easy to write in TypeScript.
- **Cons:** the client is untrusted; Supabase PostgREST exposes the database directly, so bypassing an Edge Function bypasses the permission check.

## Consequences

- **Positive:** security is enforced directly at the database layer, consistently across PostgREST, RPC, and Realtime.
- **Negative:** requires writing and maintaining a pgTAP test matrix for every `(role × table × operation)` tuple.
- **Risks:** a `SECURITY DEFINER` function can bypass RLS if `search_path` is misconfigured or input validation is missing; the rule that `admin` cannot issue `admin`/`owner` invites must be explicitly enforced in the RPC implementation. Mitigation: always set `search_path = ''`, schema-qualify table names, and lock behavior down with pgTAP tests (see ADR 0023).

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 2, 3, 7)
- Stock changes via Postgres functions: [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md)
- Invites: [0013-hashed-invite-tokens.md](./0013-hashed-invite-tokens.md)
- Image storage: [0017-product-images.md](./0017-product-images.md)
- pgTAP testing: [0023-testing-strategy.md](./0023-testing-strategy.md)
- Extended by: [ADR 0031](./0031-no-private-items-in-v1.md), [ADR 0032](./0032-household-scoped-unique-constraints.md), [ADR 0033](./0033-admin-permissions-and-invite-limits.md), [ADR 0034](./0034-items-column-grants.md), [ADR 0037](./0037-account-and-household-deletion.md)

## Implementation notes

Added from [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md) (does not change the decision above):
- Place `has_role()` in the `private` schema (not exposed to PostgREST), use `SECURITY DEFINER`, `SET search_path = ''`, filter `households.deleted_at IS NULL`, wrap `(SELECT auth.uid())`, `REVOKE EXECUTE ... FROM PUBLIC, anon`, and grant `USAGE`/`EXECUTE` to `authenticated` so RLS policies can call it ([SEC-03](../reviews/2026-12-30-supabase-security-review.md#sec-03)).
- Always write policies `TO authenticated`, wrap `(SELECT private.has_role(...))`, include both `USING` and `WITH CHECK` on `UPDATE`, and do not use `auth.role()`. Any views must use `WITH (security_invoker = true)` ([SEC-03](../reviews/2026-12-30-supabase-security-review.md#sec-03)).
- Use composite FKs `(household_id, ...)` for every intra-household reference (especially `item_persons`, `items`, `stock_lots`, `stock_movements`, `categories.parent_id`, `persons.linked_user_id`, and `notification_prefs`) ([SEC-02](../reviews/2026-12-30-supabase-security-review.md#sec-02)).
- `profiles`: allow reading only one's own row or rows of shared-household members; `UPDATE` must check `last_household_id IS NULL OR private.has_role(last_household_id, 'viewer')` ([SEC-10](../reviews/2026-12-30-supabase-security-review.md#sec-10)).
- Audit user-reference columns (`created_by`, `added_by`, `resolved_by`, `persons.linked_user_id`) use `ON DELETE SET NULL` so account deletion does not erase stock history ([DB-02](../reviews/2026-12-30-supabase-security-review.md#db-02)).
- Index every FK column and add the reverse index `household_members(user_id, household_id)` ([PERF-01](../reviews/2026-12-30-supabase-security-review.md#perf-01)); consider `FORCE ROW LEVEL SECURITY` as defense in depth ([DB-06](../reviews/2026-12-30-supabase-security-review.md#db-06)).
