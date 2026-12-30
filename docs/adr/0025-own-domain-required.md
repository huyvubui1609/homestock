# 0025. Require a custom domain before family rollout

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Two technical constraints tie directly to the domain name:
1. **Resend SMTP** only sends login emails (6-digit OTP) from a DNS-verified domain.
2. **PWAs are bound to their origin (scheme + domain + port):** IndexedDB data, caches, Home Screen install state, login sessions, and web push permissions are all isolated per origin. Changing domains after family members install the app forces everyone to reinstall, log in again, re-enable notifications, and lose pending queued operations.

Additionally, the GitHub Student Pack includes a `.me` domain via Namecheap, but it is free only for the **first year**; standard renewal pricing applies starting year two.

## Decision

Finalize and purchase/activate a **custom domain before rolling out to family members** (during internal staging development, temporary preview/`pages.dev` subdomains can be used for UI work, but do not invite family members to install the app on a temporary domain).

Before picking a TLD:
- Check the **renewal price starting year two** (especially if using the GitHub Student Pack first-year `.me` offer).
- Consider transferring DNS to **Cloudflare (free)** to manage both Cloudflare Pages and Resend email verification records in one place.

## Considered options

### Option A: Finalize a stable custom domain before family rollout (selected)
- **Pros:** avoids reinstalling the PWA, preserves sessions/queues, and lets Resend SMTP verify and send real OTP emails.
- **Cons:** incurs annual domain renewal costs (after the first free year if using a promo) and requires finalizing the product name early.

### Option B: Start on Cloudflare's temporary `*.pages.dev` domain and switch later
- **Pros:** delays naming decisions.
- **Cons:** cannot verify a sending domain in Resend; moving to a custom domain later forces all users to reinstall the PWA, log in again, re-grant push permissions, and risk losing unsynced mutation queues.

## Consequences

- **Positive:** family members install only once, and OTP emails sent from a proper domain are less likely to land in spam.
- **Negative:** finalizing the product name and domain sits on the open-questions list (see [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)) and blocks official release.
- **Risks:** forgetting to renew the domain in year two breaks the PWA, invite links, and OTP emails. Mitigation: pick a domain with reasonable renewal pricing and turn on early renewal reminders.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 9, 11)
- PWA and per-origin storage limits: [0002-build-as-pwa.md](./0002-build-as-pwa.md)
- OTP auth via Resend: [0012-otp-and-google-auth.md](./0012-otp-and-google-auth.md)
- Cloudflare Pages hosting: [0020-cloudflare-pages-hosting.md](./0020-cloudflare-pages-hosting.md)
- Open questions: [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)
- Supplemented by: [ADR 0030](./0030-product-name-and-domain.md)
