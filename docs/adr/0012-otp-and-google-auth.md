# 0012. Authentication with 6-digit email OTP and Google via Resend SMTP

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The app runs as a PWA on both Android and iOS. On iOS, a PWA installed to the Home Screen has storage completely isolated from Safari. In addition, the project has no Apple Developer account, so Sign in with Apple cannot be used. Supabase's default SMTP can only send 2 emails/hour and only to project team members ([Supabase docs](https://supabase.com/docs/guides/auth/auth-smtp)).

## Decision

Design the sign-in flow as follows:

- **Primary method:** email + **6-digit OTP**. Users read the code from their mail app and type it directly into the installed PWA, without relying on a browser to open a link.
- **Secondary method:** sign in with **Google**. The redirect/OAuth flow must be thoroughly tested on an installed iOS PWA in milestone M1.
- **No Sign in with Apple**, because there is no Apple Developer account.
- **No magic links.**
- **Custom SMTP via Resend:** configure Resend as the SMTP provider for Supabase Auth (free plan: 100 emails/day, 3,000 emails/month per [Resend docs](https://resend.com/docs/knowledge-base/account-quotas-and-limits)). This requires a verified custom domain before rolling out to family members (see ADR 0025).

## Considered options

### Option A: Email + 6-digit OTP (primary) and Google (secondary), sent via Resend (selected)
- **Pros:** works reliably inside an installed iOS PWA (never leaves the app's storage context), no passwords to remember, and Resend's free quota covers many households.
- **Cons:** requires domain verification on Resend; the Google OAuth flow on standalone iOS still needs careful testing.

### Option B: Email magic links
- **Pros:** users just tap a link instead of typing 6 digits.
- **Cons:** on iOS, tapping a link in email opens Safari instead of the installed PWA. The session is stored in Safari, so returning to the app leaves the user signed out.

### Option C: Traditional passwords
- **Pros:** does not consume sign-in emails on every login.
- **Cons:** adds onboarding friction for older family members, and still requires a password-reset flow over SMTP.

### Option D: Sign in with Apple / Supabase default SMTP
- **Pros:** familiar to iPhone users / no extra SMTP setup.
- **Cons:** Sign in with Apple requires an Apple Developer account; Supabase default SMTP is limited to 2 emails/hour and team members only, so it cannot serve family members.

## Consequences

- **Positive:** reliable sign-in on iOS PWAs, no need to store or hash user passwords, zero email cost initially.
- **Negative:** requires configuring DNS (SPF/DKIM) for Resend before testing sends to family members.
- **Risks:** OTP emails can land in spam if DNS is misconfigured or sends spike. Mitigation: verify all Resend DNS records on the custom domain and keep email content concise.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 4, 8, 9)
- PWA and iOS limits: [0002-build-as-pwa.md](./0002-build-as-pwa.md)
- Own domain requirement: [0025-own-domain-required.md](./0025-own-domain-required.md)

## Implementation notes

Added from [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Set an exact `Site URL` (no wildcard) and a narrow `Redirect URLs` allow-list for Google OAuth; avoid broad wildcards like `https://*.pages.dev/**` ([SEC-09](../reviews/2026-12-30-supabase-security-review.md#sec-09)).
- Add a 60-second resend countdown in the OTP UI (Supabase Auth defaults to 1 request/60s per user and 30 requests/5 minutes per IP). When deleting a user, revoke sessions/JWTs first because deleting the user does not immediately invalidate unexpired access tokens ([SEC-09](../reviews/2026-12-30-supabase-security-review.md#sec-09), [DB-02](../reviews/2026-12-30-supabase-security-review.md#db-02)).
