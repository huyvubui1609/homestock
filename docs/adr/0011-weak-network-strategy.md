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
- Supplemented by: [ADR 0032](./0032-household-scoped-unique-constraints.md), [ADR 0034](./0034-items-column-grants.md), [ADR 0039](./0039-persistent-browser-storage.md), [ADR 0040](./0040-ui-skill-roles-and-design-principles.md), [ADR 0044](./0044-offline-queue-drop-rules-and-local-sign-out.md)

## Implementation notes

Added from [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- On iOS, a PWA installed to the Home Screen is exempt from Safari ITP's 7-day eviction rule, but WebKit can still evict `IndexedDB` under storage pressure or if the user removes the icon. Call `navigator.storage?.persist?.()` and never treat the local queue as the sole source of truth ([SEC-11](../reviews/2026-12-30-supabase-security-review.md#sec-11)).

Added with the queue replay and sign-out cleanup fix:
- Replay drops a queued mutation only on positive evidence of a final server rejection: SQLSTATE `42501`, class `22`, class `23`, class `P0`, or an item `version` conflict. It then shows a notice, reloads server data, and continues with the next mutation. Network, timeout, expired-JWT, and server-side errors keep the mutation queued and stop the replay, because a wrong "permanent" verdict deletes the user's work.
- A mutation the deployed API cannot process (PostgREST `PGRST1xx` or `PGRST2xx`, SQLSTATE class `42` other than `42501`) is retried on 5 replay attempts and then dropped the same way. The attempts cover a client build that is briefly ahead of the database or a stale PostgREST schema cache.
- Replay checks for a session before each mutation and stops when there is none. A request without a session reaches the server as `anon` and returns `42501`, which would otherwise drop the whole queue after a failed token refresh.
- `item_create` has no `client_op_id` on the server. A replayed insert that fails with `23505` on the item's own key (`items_pkey` or `items_household_id_key`) is treated as already applied, and its person links are sent with duplicates ignored. A `23505` on the active-barcode index stays a rejection.
- Edits to one item made offline on top of each other are all queued with the `version` the client last saw. Within one replay, a later edit queued with that same `version` is sent with the `version` the earlier edit returned.
- Known limits of the `version` check on replay, all of which end in a dropped edit and the notice: an edit queued behind a stock movement on the same item (the `items` trigger raises `version` on every update, including quantity changes); an edit whose earlier sibling was applied in a previous replay; and an edit that was applied but whose response was lost. Closing them needs a server-side change (for example an idempotent edit function, or raising `version` only on metadata changes) and its own ADR.
- The Supabase `SIGNED_OUT` event clears the TanStack Query cache and the failed-sync flag, not the mutation queue, because Supabase also emits it when a token refresh fails for good or the session is revoked. `AuthProvider.signOut` clears the queue after a successful user-initiated sign-out. The sign-out button uses the `local` scope, so it does not revoke the user's sessions on other devices ([ADR 0044](./0044-offline-queue-drop-rules-and-local-sign-out.md)).
- Replay strips `quantity`, `created_at`, and `updated_at` from `item_create` payloads queued by older client builds. Clients have no `INSERT` privilege on those columns, so the insert would otherwise be rejected with `42501` and dropped.
