# 0011. Weak-network strategy (mutation queue, not full offline)

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Users often open the app in supermarkets, underground parking garages, basements, or bathrooms with weak signal. However, supporting multi-day full offline mode with complex conflict resolution (CRDT/sync engine) takes a lot of effort and is not needed for v1.0.

## Decision

Do not build full offline mode in v1.0 (put it on the "Deferred past v1.0" list). Weak-network scenarios must be supported through these mechanisms:

- **Offline app shell:** the service worker (Workbox) precaches the entire app shell so it opens immediately without a connection.
- **Instant reads:** the TanStack Query cache is persisted to IndexedDB; launching the app shows cached data immediately and refreshes in the background.
- **Single-shot prefetch:** on launch, call one RPC `get_household_snapshot` to fetch all active household data (items, lots, categories, locations, persons, shopping list). For a household with a few hundred items, the payload is only ~100–200 KB.
- **Persistent mutation queue:** actions taken offline update the UI immediately (optimistically), save the mutation to IndexedDB, and replay sequentially once back online. Show a small status bar (for example: `Offline · 3 changes pending`, UI: "Đang ngoại tuyến · 3 thay đổi chờ gửi").
- **Idempotency (prevent double deduction):** each operation generates a `client_op_id` (client-side UUID). `stock_movements.client_op_id` has a `UNIQUE` constraint; if the server receives a duplicate operation, it returns the previous result.
- **Delta operations:** send "consume 1" or "purchase 2" instead of "set quantity = 3", so simultaneous taps from two people both apply accurately.
- **Offline item creation:** use a client-generated UUID as the PK so a follow-up purchase for the newly created item can still be queued.
- **Conflict control on item edits:** send `version`; if it differs from the server, show `Someone just edited this item` (UI: "Có người vừa sửa món này") and reload the latest copy (optimistic concurrency).
- **Over-deduction (clamp-to-zero):** when a late-arriving operation pushes total deductions past current stock, the server clamps stock to `0`, records a note in the stock movement, and the app notifies the user.

## Considered options

### Option A: IndexedDB cache + snapshot RPC + delta queue with `client_op_id` (selected)
- **Pros:** simple, enough for brief signal drops while shopping or using items; directly leverages TanStack Query and Postgres `UNIQUE` + `FOR UPDATE`.
- **Cons:** does not resolve complex conflicts when multiple people make deep edits offline for days.

### Option B: Full offline sync engine / CRDT (e.g., PowerSync, ElectricSQL, Automerge)
- **Pros:** smooth multi-day offline work across multiple devices.
- **Cons:** adds complex infrastructure/services or libraries, hard to combine with Postgres stock functions using `FOR UPDATE` and business constraints; far beyond v1.0 scope.

### Option C: Require network connectivity for every action
- **Pros:** no need to manage a local queue or optimistic state.
- **Cons:** breaks the core experience in supermarkets/parking garages and easily drops taps on **−** when signal fluctuates.

## Consequences

- **Positive:** the app opens fast, **−**/**+** taps respond immediately, and retries never duplicate transactions.
- **Negative:** queue replay order must be handled carefully (creating an item must finish before sending a purchase for that item), along with non-retryable error states.
- **Risks:** iOS users who switch domains or open Safari instead of the installed PWA get a separate IndexedDB and lose pending queued actions (see ADRs 0002 and 0025).

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 1, 5, 6)
- Database conventions (UUID): [0005-database-conventions.md](./0005-database-conventions.md)
- Stock changes via Postgres functions: [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md)
- PWA bundling: [0015-pwa-inject-manifest.md](./0015-pwa-inject-manifest.md)
- Own domain requirement: [0025-own-domain-required.md](./0025-own-domain-required.md)
- Supplemented by: [ADR 0032](./0032-household-scoped-unique-constraints.md), [ADR 0034](./0034-items-column-grants.md), [ADR 0039](./0039-persistent-browser-storage.md), [ADR 0040](./0040-ui-skill-roles-and-design-principles.md)

## Implementation notes

Added from [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- On iOS, a PWA installed to the Home Screen is exempt from Safari ITP's 7-day eviction rule, but WebKit can still evict `IndexedDB` under storage pressure or if the user removes the icon. Call `navigator.storage?.persist?.()` and never treat the local queue as the sole source of truth ([SEC-11](../reviews/2026-12-30-supabase-security-review.md#sec-11)).
