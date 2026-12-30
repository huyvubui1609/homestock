# 0039. Persistent browser storage for the pending-operations queue

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

[ADR 0011](./0011-weak-network-strategy.md) stores the TanStack Query cache and pending mutation queue in IndexedDB. On iOS, Home Screen PWAs are exempt from Safari ITP's 7-day eviction rule, but WebKit can still evict storage when device space runs low or the app sits unopened ([SEC-11](../reviews/2026-12-30-supabase-security-review.md#sec-11)). We need to reduce that risk and surface stale pending operations to users.

## Decision

1. **Request persistent storage:** call `navigator.storage?.persist?.()` after the user signs in inside the installed app.
2. **Show pending count:** the status bar always displays the count of queued operations waiting to be sent.
3. **Stale warning:** if any operation has waited more than **24 hours**, show a clear warning urging the user to reconnect and sync.
4. **v1.0 scope boundary:** accept the remaining risk that iOS may still evict storage when the app goes unused for long periods; multi-day offline use is out of scope for v1.0.

## Considered options

### Option A: Call `storage.persist()` + always show pending count + warn past 24 hours (selected)
- **Pros:** uses a standard browser API with no extra dependencies, shows users clearly when changes have not synced, and preserves the v1.0 boundary (weak networks, not multi-day offline).
- **Cons:** `persist()` is only a hint to the browser and does not guarantee retention on iOS under low storage or long inactivity.

### Option B: Build local push reminders or an advanced background sync engine
- **Pros:** increases chances of reminding users to open the app and flush queued writes.
- **Cons:** complex and poorly supported in the background on iOS WebKit; far beyond v1.0 weak-network scope.

### Option C: Hide the count of long-pending operations
- **Pros:** slightly quieter UI.
- **Cons:** users cannot tell old operations never reached the server and may lose them silently if WebKit evicts IndexedDB.

## Consequences

- **Positive:** lowers the chance of automatic browser eviction of cache/queue data and alerts users early when an operation sits stuck past 24 hours.
- **Negative:** each queued mutation item must store `created_at` to calculate the 24-hour threshold.
- **Risks:** iOS can still clear IndexedDB when storage runs low or if the user removes the PWA icon from the Home Screen. Mitigation: remind users to open and use the installed PWA instead of Safari, and show a clear warning for operations pending over 24 hours.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 1, 6)
- Review report: [SEC-11](../reviews/2026-12-30-supabase-security-review.md#sec-11)
- Supplements: [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
- PWA and iOS limits: [0002-build-as-pwa.md](./0002-build-as-pwa.md)
