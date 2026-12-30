# Cloudflare Pages Deployment Guide

Deployment configuration for the **Kho Nhà** (`homestock`) frontend PWA using Cloudflare Pages Git integration (see [ADR 0020](./adr/0020-cloudflare-pages-hosting.md), [ADR 0021](./adr/0021-environments-and-cicd.md), and [ADR 0043](./adr/0043-cloud-only-development-and-verification.md)).

## Build Configuration

Connect the private GitHub repository in **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git** with these settings:

| Setting | Value |
|---|---|
| Project name | `homestock` |
| Framework preset | `Vite` |
| Build command | `pnpm run build` |
| Output directory | `dist` |
| Root directory | `/` |

## Environment Variables

Configure these under **Settings → Environment variables**. Set values separately for **Production** (currently staging on `main`) and **Preview** deployments:

| Variable | Value | Notes |
|---|---|---|
| `NODE_VERSION` | `26` | Matches `.node-version`, `.nvmrc`, and `engines.node` in `package.json` ([ADR 0029](./adr/0029-nodejs-version.md)). Fall back to `24` if Cloudflare Pages does not yet support Node 26. |
| `PNPM_VERSION` | `10.6.1` | Matches `packageManager` in `package.json`. |
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` | Public Supabase project URL. Point `main` and Preview builds to the `staging` project until family rollout. |
| `VITE_SUPABASE_ANON_KEY` | `<supabase-anon-key>` | Public anon key only (protected by Postgres RLS). |

> **Security:** Every `VITE_*` variable is embedded into the public client bundle at build time. Never add `service_role`, `SUPABASE_DB_PASSWORD`, `SUPABASE_ACCESS_TOKEN`, Resend, VAPID, or `age` private keys to Cloudflare Pages.

## Branch Rules

Configure under **Settings → Builds & deployments → Branch control**:

- **Production branch:** `main` — serves the **staging** frontend before family rollout ([ADR 0021](./adr/0021-environments-and-cicd.md)). Merges to `main` touching `supabase/**` also trigger [`.github/workflows/deploy-staging.yml`](../.github/workflows/deploy-staging.yml) to push database migrations to the Supabase `staging` project.
- **Preview deployments:** enable for **all non-production branches and pull requests** — Cloudflare Pages generates ephemeral preview URLs per PR for visual checks and physical-device testing (iOS Safari, Android Chrome, and BrowserStack) without running local servers ([ADR 0043](./adr/0043-cloud-only-development-and-verification.md)).

## Security and Cache Headers Verification

Cloudflare Pages automatically honors [`public/_headers`](../public/_headers), which Vite copies verbatim into `dist/_headers` during `pnpm run build`:

- **Global security headers (`/*`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`, and a restrictive `Content-Security-Policy` permitting `'self'`, `'wasm-unsafe-eval'` (barcode scanner WASM), Supabase HTTPS/WSS origins, and Sentry.
- **No-cache entry points:** `/index.html`, `/sw.js`, and `/service-worker.js` return `Cache-Control: no-cache` so app shells and service worker updates propagate promptly (`vite.config.ts` emits `service-worker.js`).
- **Immutable hashed assets:** `/assets/*` returns `Cache-Control: public, max-age=31536000, immutable`.

### Post-deploy checklist

Run against each new preview or staging URL (replace `<url>`):

1. Check headers on the root document and service worker:
   ```sh
   curl -sI https://<url>/ | grep -iE 'content-security-policy|x-content-type-options|x-frame-options|referrer-policy|permissions-policy|cache-control'
   curl -sI https://<url>/index.html | grep -i cache-control
   curl -sI https://<url>/service-worker.js | grep -i cache-control
   ```
   Confirm security headers are present and entry points return `Cache-Control: no-cache`.
2. Check a hashed asset under `/assets/` returns `Cache-Control: public, max-age=31536000, immutable`.
3. Open a deep route directly (for example, `https://<url>/items/test`) to verify SPA fallback serves the app without a 404.
4. Check browser DevTools console for CSP violations affecting Supabase API/Realtime/Storage, Sentry, or barcode scanning WASM (also note `Referrer-Policy` protects `/join/<token>` invite links per [ADR 0013](./adr/0013-hashed-invite-tokens.md)).

## Related

- Security headers: [public/_headers](../public/_headers)
- Staging DB deploy workflow: [.github/workflows/deploy-staging.yml](../.github/workflows/deploy-staging.yml)
- Hosting decision: [ADR 0020](./adr/0020-cloudflare-pages-hosting.md)
- Environments and CI/CD: [ADR 0021](./adr/0021-environments-and-cicd.md)
- Node.js version pinning: [ADR 0029](./adr/0029-nodejs-version.md)
- Cloud-only verification: [ADR 0043](./adr/0043-cloud-only-development-and-verification.md)
