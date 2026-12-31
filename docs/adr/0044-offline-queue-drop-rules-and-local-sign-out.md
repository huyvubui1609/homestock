# 0044. Offline queue drop rules and device-local sign-out

- **Status:** Accepted
- **Date:** 2026-12-31

## Context

[ADR 0011](./0011-weak-network-strategy.md) stores unsent changes in an IndexedDB mutation queue and replays them in order. It left three points open:

- **A rejected mutation blocked the queue.** Replay is sequential, so a queued mutation that the server rejects for good used to stop every mutation behind it.
- **`SIGNED_OUT` is not always a user action.** The Supabase client emits `SIGNED_OUT` for the sign-out button, and also when a token refresh fails for good (for example when the response to a refresh was lost on a weak network and the rotated refresh token is then rejected) or when the session is revoked. Clearing the queue on that event deletes unsent work the user never agreed to lose.
- **The default sign-out scope is global.** `supabase.auth.signOut()` without a scope ends the user's sessions on every device, including devices that hold their own unsent changes.

## Decision

1. **Drop rules:** replay removes a queued mutation only on positive evidence of a final server rejection: SQLSTATE `42501`, class `22`, class `23`, class `P0`, or an item `version` conflict. It then continues with the next mutation. A mutation the deployed API cannot process (PostgREST `PGRST1xx` or `PGRST2xx`, SQLSTATE class `42` other than `42501`) is removed when its 5th replay attempt fails; the count is the mutation's stored `retry_count`, which every failed attempt raises. Network, timeout, expired-session, and server-side errors keep the mutation queued and stop the replay. Replay sends nothing without a session.
2. **Notice instead of a dead-letter store:** when a replay removed at least one mutation, the client shows one notice, "Some changes could not be sent and were skipped. Please review and redo them if needed." (UI: "Có vài thay đổi không gửi được nên đã bỏ qua. Bạn xem lại và làm lại nếu cần nhé."), and reloads server data. Removed mutations are deleted, not moved to a separate dead-letter store; the user redoes the change after reading the notice.
3. **Device-local sign-out:** `AuthProvider.signOut` calls `supabase.auth.signOut({ scope: 'local' })`. It ends the session on the current device only.
4. **The queue is cleared only when the user signs out on purpose:** `AuthProvider.signOut` clears the queue after Supabase reports a successful sign-out. Both callers are explicit user actions: the sign-out button in settings, which asks for confirmation when unsent changes exist, and the sign-out that follows a confirmed account deletion. A failed sign-out keeps the session and the queue.
5. **`SIGNED_OUT` alone keeps the queue:** the `SIGNED_OUT` event by itself clears the TanStack Query cache and the failed-sync flag, never the queue. The kept queue replays after the next sign-in.

## Considered options

### Option A: Local scope, queue cleared only by a user-initiated sign-out (selected)
- **Pros:** unsent work survives a sign-out the user did not start; other devices stay signed in and keep their own queues; no change to the stored queue format.
- **Cons:** after an involuntary sign-out the queue stays on the device until someone signs in again (see Risks).

### Option B: Clear the queue on every `SIGNED_OUT` event
- **Pros:** one cleanup path; the next account on the device can never replay the previous account's mutations.
- **Cons:** loses unsent work after a failed token refresh on a weak network, which is the situation the queue exists for.

### Option C: Global sign-out scope
- **Pros:** one tap ends every session of the account.
- **Cons:** signs out the user's other devices, which hold their own queues and would show no confirmation there.

### Option D: Tag each queued mutation with the user id and replay only the owner's mutations
- **Pros:** closes the cross-account case in Risks without deleting anything.
- **Cons:** adds queue states (mutations waiting for another account) and changes the stored queue shape; deferred until shared devices are common.

## Consequences

- **Positive:** unsent work survives an involuntary sign-out and replays after the next sign-in; one rejected mutation no longer blocks the mutations behind it.
- **Negative:** a rejected change is gone after the notice, and the notice does not list which changes were removed. Signing out on one device does not end sessions on other devices, and v1.0 has no "sign out everywhere" action.
- **Risks:** after an involuntary sign-out the queue stays on the device. If a different account then signs in on the same browser profile, replay runs under that account:
  - Stock mutations for a household where that account lacks the `member` role are rejected with `42501` by the `stock_*` functions and dropped with the notice. An item edit there matches no row under the `items_update` policy, is handled as a `version` conflict, and is dropped the same way.
  - Queued item creations carry the previous user's id in `created_by`. The `items_insert` policy requires `created_by = auth.uid()`, so they are rejected and dropped the same way.
  - Stock mutations and item edits for a household where the new account has the `member` role are applied, and the `stock_*` functions record the new account as the author of each movement.

  Mitigation: the household is the trust boundary ([ADR 0031](./0031-no-private-items-in-v1.md)), so the new account could have made the same changes itself; the cached household data is still cleared on `SIGNED_OUT`; Option D is the upgrade path if shared devices become common.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (section 6)
- Supplements: [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
- Authentication: [0012-otp-and-google-auth.md](./0012-otp-and-google-auth.md)
- Household as the trust boundary: [0031-no-private-items-in-v1.md](./0031-no-private-items-in-v1.md)
- `items` column grants: [0034-items-column-grants.md](./0034-items-column-grants.md)
- Persistent browser storage: [0039-persistent-browser-storage.md](./0039-persistent-browser-storage.md)
