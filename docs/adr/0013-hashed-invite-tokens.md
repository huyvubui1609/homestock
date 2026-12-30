# 0013. Invite mechanism with random tokens stored only as SHA-256 hashes

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Household owners and admins need to invite family members using a `https://<domain>/join/<token>` link or QR code. If `household_invites` stores raw tokens or uses short codes, a database read leak or brute-force guessing would let strangers join someone else's household.

## Decision

Design the `household_invites` table and join flow as follows:

- **Token:** generate 32 cryptographically random bytes. Return a link formatted as `https://<domain>/join/<token>` (a QR code can be generated from this link).
- **Store hash only:** the database stores only `token_hash` (SHA-256, `UNIQUE`), never the raw token.
- **Control attributes:** each invite has `role`, `expires_at` (default 7 days), `max_uses`, `use_count`, `created_by`, and `revoked_at` (revocable).
- **Unauthenticated user flow:** opening the link prompts sign-in first (preserving the token across sign-in), then automatically calls the join function.
- **Brute-force protection:** rate-limit failed token attempts.

## Considered options

### Option A: 32-byte token, SHA-256 hash only + expiry + max_uses + rate limit (selected)
- **Pros:** even a leaked database dump does not expose active invite links; usage counts are controlled and links can be revoked immediately; 32 bytes of entropy cannot be guessed.
- **Cons:** an existing link cannot be shown again after creation (if lost, create a new link).

### Option B: Store plaintext tokens directly in the database
- **Pros:** invite links can be viewed and copied again at any time.
- **Cons:** any data or backup leak exposes every unexpired invite.

### Option C: Short 6-digit invite code read over the phone
- **Pros:** easy to type manually.
- **Cons:** code space is too small, relies heavily on rate limiting, and is easy to brute-force; link + QR is already convenient for family groups.

## Consequences

- **Positive:** small attack surface, mistaken links can be revoked immediately, and each invite batch carries a clear role.
- **Negative:** milestone M1 must implement rate-limit storage/enforcement (Edge Function or IP/user counter table) and prevent `admin` from creating `owner`/`admin` invites.
- **Risks:** because the token lives in the URL, avoid leaking `Referer` to third parties (handle via `Referrer-Policy` in `_headers`, see ADR 0020) and do not log full `/join/<token>` URLs to Sentry.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 4, 7)
- Multi-household tenancy and roles: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md)
- Hosting and security headers: [0020-cloudflare-pages-hosting.md](./0020-cloudflare-pages-hosting.md)
- Sentry error monitoring: [0024-sentry-error-monitoring.md](./0024-sentry-error-monitoring.md)
- Supplemented by: [ADR 0033](./0033-admin-permissions-and-invite-limits.md)

## Implementation notes

Added from [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Encode the 32-byte token as base64url (no padding); add `CHECK (role IN ('admin', 'member', 'viewer'))` and never return `token_hash` to clients ([SEC-05](../reviews/2026-12-30-supabase-security-review.md#sec-05)).
- Use a single atomic `UPDATE ... WHERE revoked_at IS NULL AND expires_at > now() AND (max_uses IS NULL OR use_count < max_uses) RETURNING ...` to prevent exceeding `max_uses` on concurrent joins; do not increment `use_count` if the caller is already a member.
- Enforce rate limiting at the single public entry point (if exposing the RPC directly, count in Postgres; if behind an Edge Function, `REVOKE` the internal RPC from `authenticated`) ([SEC-05](../reviews/2026-12-30-supabase-security-review.md#sec-05)).
  - Finalized in [ADR 0033](./0033-admin-permissions-and-invite-limits.md): Postgres rate limiting (`invite_attempts`) inside `invite_accept` with `FOR UPDATE` locking.
