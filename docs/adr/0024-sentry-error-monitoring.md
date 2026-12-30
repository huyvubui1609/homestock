# 0024. Runtime error monitoring with Sentry free tier

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Once family members install the PWA and use it daily on different Android/iOS phones, runtime errors (especially JS errors on iOS WebKit, weak-network queue replay failures, or RPC errors) are hard to reproduce without automated capture.

## Decision

Integrate the **Sentry free tier** to capture and alert on frontend runtime errors.

Do not send sensitive data or secret tokens in error payloads (in particular, scrub/mask `/join/<token>` URLs and any personal content).

## Considered options

### Option A: Sentry free tier (selected)
- **Pros:** captures errors automatically with stack traces (supports Vite source maps), zero upfront cost, integrates cleanly with React/TypeScript.
- **Cons:** slight client bundle size increase; requires configuring sensitive data scrubbing (PII/invite tokens) and updating CSP `_headers` to allow event ingestion.

### Option B: Rely only on manual family feedback or console logs
- **Pros:** no extra dependency and no external CSP entries.
- **Cons:** no stack traces or device details, making it hard to debug errors on an iPhone without a connected computer.

### Option C: Self-hosted error tracking (self-hosted Sentry / GlitchTip)
- **Pros:** full ownership of logs.
- **Cons:** adds server cost and operational burden, contradicting the decision not to self-host a backend server (ADR 0003).

## Consequences

- **Positive:** fast detection of production errors on real family devices at zero cost.
- **Negative:** requires managing source map uploads and stripping PII in Sentry's `beforeSend` hook.
- **Risks:** accidentally sending `/join/<token>` invite tokens or private data to a third party; scrub paths in `beforeSend` and disclose the error-reporting tool in the privacy policy.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 5, 8)
- Invite mechanism: [0013-hashed-invite-tokens.md](./0013-hashed-invite-tokens.md)
- Hosting and CSP `_headers`: [0020-cloudflare-pages-hosting.md](./0020-cloudflare-pages-hosting.md)
