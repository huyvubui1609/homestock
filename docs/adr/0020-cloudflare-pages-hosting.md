# 0020. Host frontend on Cloudflare Pages instead of GitHub Pages

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The Kho Nhà frontend is a static web app (SPA/PWA). It needs free hosting that supports deep routes (like `/items/123` and `/join/<token>`), custom HTTP security/cache headers, preview deployments per PR, and terms that do not block multi-household growth or future commercialization.

## Decision

Host source code in a **private GitHub repo** (GitHub Pro via Student Pack), run CI on **GitHub Actions**, and deploy the frontend to **Cloudflare Pages** connected directly to the repo.

Configure security headers (`CSP`, `X-Content-Type-Options`, `Referrer-Policy`) and cache headers in Cloudflare Pages' `_headers` file.

| Criterion | GitHub Pages | Cloudflare Pages |
|---|---|---|
| Price | Free | Free |
| Reloading routes like `/items/123` | Requires `404.html` hack or hash router | Built-in support |
| Security and cache headers | Not configurable | `_headers` file |
| Preview deploy per PR | No | Yes |
| Bandwidth | Soft limit 100 GB/month | Unlimited for static assets |
| Terms | Prohibits commercial SaaS ([GitHub docs](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)) | No such restriction |

## Considered options

### Option A: Cloudflare Pages (selected)
- **Pros:** satisfies SPA fallback, `_headers`, PR preview URLs, unlimited static bandwidth, and no SaaS restriction; DNS can be managed alongside the domain if moved to Cloudflare.
- **Cons:** adds one extra account/platform outside GitHub to wire up for deployments.

### Option B: GitHub Pages
- **Pros:** lives directly in GitHub with no extra service setup.
- **Cons:** cannot set security headers (no CSP/`Referrer-Policy` to protect invite tokens), no native SPA routing, no PR previews, 100 GB/month soft limit, and terms prohibit commercial SaaS.

## Consequences

- **Positive:** every PR gets a preview link for quick phone testing; stronger protection via CSP and `Referrer-Policy` in `_headers`.
- **Negative:** domain, DNS, and environment variables (`VITE_SUPABASE_URL`, anon key, Sentry DSN) must stay in sync between staging and production.
- **Risks:** an overly strict CSP can block Supabase API/Realtime/Storage, Sentry, or ZXing WASM (see ADR 0016). Test preview builds thoroughly before releasing.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 7, 9)
- Invites (`Referer` protection): [0013-hashed-invite-tokens.md](./0013-hashed-invite-tokens.md)
- Barcode scanning (WASM and CSP): [0016-barcode-scanning.md](./0016-barcode-scanning.md)
- Own domain requirement: [0025-own-domain-required.md](./0025-own-domain-required.md)
