# 0033. `admin` permissions, concurrency locking, and invite rate limits in Postgres

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

[ADR 0004](./0004-multi-household-tenancy-and-rls.md) and [ADR 0013](./0013-hashed-invite-tokens.md) did not clarify which roles an `admin` may invite or remove, did not specify where invite rate limiting lives, and left a race condition that could exceed `max_uses` when two users open the same link concurrently ([SEC-05](../reviews/2026-12-30-supabase-security-review.md#sec-05)).

## Decision

1. **`admin` invite permissions:** an `admin` can only create invites for `member` or `viewer`. Only an `owner` can create an `admin` invite. There are no `owner` invites (`owner` changes only through ownership transfer).
2. **`admin` member permissions:** an `admin` can only change the role of or remove `member`/`viewer`. Only an `owner` can change the role of or remove an `admin`.
3. **Rate limiting in Postgres:** enforce it directly inside the `invite_accept` RPC via `invite_attempts (user_id, attempted_at, success)`. Reject requests after more than 10 failed attempts within 1 hour until the 1-hour window passes. Callers must sign in before accepting an invite, so counting by `user_id` is sufficient. A 32-byte token already resists brute force; this limit is defense in depth.
4. **Preventing `max_uses` races:** inside `invite_accept`, lock the invite row with `SELECT ... FOR UPDATE` before checking `revoked_at`, `expires_at`, and `max_uses`, and before incrementing `use_count` (do not increment if the caller is already a member).

```sql
CREATE TABLE public.invite_attempts (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attempted_at timestamptz NOT NULL DEFAULT now(),
  success boolean NOT NULL
);

CREATE INDEX invite_attempts_user_time_idx
  ON public.invite_attempts (user_id, attempted_at DESC);
```

## Considered options

### Option A: Rate limit in Postgres (`invite_attempts`) + `FOR UPDATE` (selected)
- **Pros:** enforced at the single entry point so direct PostgREST `/rpc/invite_accept` calls cannot bypass it; avoids a dedicated Edge Function just for rate limiting; `FOR UPDATE` serializes concurrent accepts cleanly.
- **Cons:** `invite_attempts` generates a small stream of writes that should eventually be pruned (or tolerated at family scale).

### Option B: Rate limit in an Edge Function or Cloudflare rule
- **Pros:** blocks requests before hitting Postgres.
- **Cons:** if the RPC stays callable by `authenticated`, callers can bypass it via `/rpc/...`; locking down the RPC adds an Edge Function hop and `service_role` secret management.

### Option C: Let `admin` create `admin` invites and remove other `admin`s
- **Pros:** fewer role-check branches.
- **Cons:** lets an `admin` escalate privileges silently or remove peers without `owner` involvement.

## Consequences

- **Positive:** closes rate-limit bypass, privilege escalation through invites, and `max_uses` race conditions; directly testable with pgTAP in M1.
- **Negative:** requires adding `invite_attempts` (with RLS enabled, blocking direct client reads/writes) and index `(user_id, attempted_at DESC)`.
- **Risks:** a user with repeated bad attempts can be locked out for 1 hour; acceptable because valid invite links are not typed manually. If `invite_attempts` grows large after years, add a job to prune rows older than 24 hours.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 3, 4, 7)
- Review report: [SEC-05](../reviews/2026-12-30-supabase-security-review.md#sec-05)
- Clarifies: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md), [0013-hashed-invite-tokens.md](./0013-hashed-invite-tokens.md)
