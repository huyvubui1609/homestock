# 0030. Finalize product name Kho Nhà and domain `khonha.app`

- **Status:** Superseded by [0042](./0042-english-technical-name-homestock.md)
- **Date:** 2026-12-30

## Context

[ADR 0025](./0025-own-domain-required.md) requires finalizing a custom domain before family members install the PWA because Resend SMTP requires DNS verification and PWAs isolate IndexedDB data, login sessions, and notification permissions by origin. We need to agree on the product name, technical slug, and domain purchase plan to unblock staging/production setup.

## Decision

- **Official product name:** **Kho Nhà**.
- **Technical slug** (used in code, repo, packages, buckets): `khonha`.
- **Primary domain:** buy **`khonha.app`** via **Cloudflare Registrar** (source: [Cloudflare Registrar](https://www.cloudflare.com/products/registrar/)). The `.app` TLD is on the HSTS preload list so HTTPS is mandatory; this is not an issue because Cloudflare Pages always serves HTTPS.
- **Environments:** production uses `khonha.app`, staging uses `staging.khonha.app`.
- **Fallback options in order:**
  1. `khonha.me` via GitHub Student Pack (choose only if the renewal price from year two is acceptable).
  2. Another name if both options above are unavailable.
- **Dependency sequence:** M0 and M1 run against local Supabase, with OTP emails going to Supabase CLI's Mailpit/Inbucket, so they are not blocked by the domain. The domain only blocks real Resend and Google OAuth setup on staging/production, and is mandatory before family installation (M5).
- **User action:** check availability and purchase the domain.

## Considered options

### Option A: `khonha.app` via Cloudflare Registrar (selected)
- **Pros:** sold at wholesale cost with renewal equal to purchase price; DNS already lives on Cloudflare alongside Pages, simplifying Resend records and HTTPS.
- **Cons:** requires paying registration and annual renewal from year one; availability must be checked before purchasing.

### Option B: `khonha.me` via GitHub Student Pack
- **Pros:** free for the first year.
- **Cons:** renewal pricing from year two must be checked because it may exceed Cloudflare's wholesale `.app` price; keep only as a fallback.

### Option C: Keep using a temporary name and `*.pages.dev`
- **Pros:** no domain purchase cost.
- **Cons:** cannot verify Resend SMTP and risks forcing PWA reinstalls and losing queued mutations when changing origin later (see [ADR 0025](./0025-own-domain-required.md)).

## Consequences

- **Positive:** locking the name and slug aligns repo, package, bucket, and DNS naming from M0 without blocking M0–M1 while waiting on domain purchase.
- **Negative:** incurs annual domain renewal cost.
- **Risks:** `khonha.app` might already be registered when checked. Mitigation: follow the agreed fallback order and enable early renewal reminders.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 9, 11)
- Custom domain requirement: [0025-own-domain-required.md](./0025-own-domain-required.md)
- Cloudflare Pages hosting: [0020-cloudflare-pages-hosting.md](./0020-cloudflare-pages-hosting.md)
- OTP auth via Resend: [0012-otp-and-google-auth.md](./0012-otp-and-google-auth.md)
- Superseded by: [0042-english-technical-name-homestock.md](./0042-english-technical-name-homestock.md)
