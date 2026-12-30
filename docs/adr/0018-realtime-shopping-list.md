# 0018. Use Supabase Realtime for the shopping list

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

When two household members shop together, or one person at home marks an item to buy, the other person's shopping list should update immediately to prevent duplicate purchases or missed items.

## Decision

Enable Supabase Realtime (respecting RLS) on `shopping_list_items` to push live changes across devices that have the shopping list / shopping mode open.

When a change event arrives, the client updates or invalidates the TanStack Query cache for the shopping list (and related snapshot data if an entry was bought via `stock_purchase`). Do not enable Realtime broadly on historical tables like `stock_movements` in v1.0.

## Considered options

### Option A: Supabase Realtime scoped to `shopping_list_items` (selected)
- **Pros:** built into Supabase, respects RLS, no custom WebSocket server needed, low latency while co-shopping, and saves connections/events by limiting the table scope.
- **Cons:** WebSocket connections can drop repeatedly on weak supermarket networks, so the client still needs to refetch when connectivity returns or the app returns to the foreground.

### Option B: Periodic polling (e.g., every 5–10 seconds)
- **Pros:** simple; no persistent WebSocket connection.
- **Cons:** leaves a 5–10 second duplicate-purchase window, drains battery, and makes unnecessary API calls when nothing changes.

### Option C: Enable Realtime on all inventory tables (`items`, `stock_lots`, `stock_movements`)
- **Pros:** every screen updates immediately.
- **Cons:** unnecessary for v1.0 needs, increases event load, and complicates optimistic cache management.

## Consequences

- **Positive:** two shoppers see checked-off items almost instantly without pulling to refresh.
- **Negative:** requires automatic reconnect and refetch when going from offline to online or returning to the tab.
- **Risks:** RLS on `shopping_list_items` and the Supabase Realtime publication must be configured accurately and tested so households never receive another household's events.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 5, 8)
- Use Supabase as backend: [0003-use-supabase-backend.md](./0003-use-supabase-backend.md)
- Weak-network strategy: [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
- Supplemented by: [ADR 0032](./0032-household-scoped-unique-constraints.md), [ADR 0035](./0035-stock-shopping-notification-rules.md)

## Implementation notes

Added from [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- `postgres_changes` does not enforce RLS on `DELETE` events. Revoke direct `DELETE` privileges from `authenticated` on `shopping_list_items` and transition status via `UPDATE` only (`status = 'dismissed' | 'bought'`) ([SEC-08](../reviews/2026-12-30-supabase-security-review.md#sec-08)).
