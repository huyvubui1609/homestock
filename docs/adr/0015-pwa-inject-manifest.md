# 0015. PWA bundling with `vite-plugin-pwa` in `injectManifest` mode

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The app needs two service worker capabilities: (1) precaching the entire app shell with Workbox so it opens on weak or absent connections, and (2) listening to `push` and `notificationclick` events to show daily web push notifications (and open the right screen when tapped).

## Decision

Use `vite-plugin-pwa` with the `injectManifest` strategy.

Write a custom TypeScript service worker that uses Workbox modules to precache the manifest injected at build time, while handling `push` and `notificationclick` listeners directly.

## Considered options

### Option A: `vite-plugin-pwa` in `injectManifest` mode (selected)
- **Pros:** keeps Workbox's automatic precache manifest generation and Vite integration, while giving full control over `push`, `notificationclick`, and SW update logic.
- **Cons:** requires maintaining a custom SW file and testing the update lifecycle for new releases.

### Option B: `vite-plugin-pwa` in `generateSW` mode
- **Pros:** minimal configuration; no custom SW file to maintain.
- **Cons:** Workbox generates the entire SW, so custom web push and notification click navigation handlers cannot be written directly inside it.

### Option C: Hand-written service worker without Workbox
- **Pros:** no build plugin dependency.
- **Cons:** requires manually tracking hashed precache assets and cleaning old caches, which easily leaves clients stuck on stale versions.

## Consequences

- **Positive:** combines app-shell precaching and web push handling in a single service worker.
- **Negative:** requires careful testing on both Chromium and WebKit/iOS during new builds so users do not get stuck on stale JS.
- **Risks:** wrong cache headers on `index.html` or the SW file can delay updates; set appropriate cache headers in `_headers` (see ADR 0020).

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 6, 8)
- Weak-network strategy: [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
- Web push notifications: [0019-daily-web-push-digest.md](./0019-daily-web-push-digest.md)
- Cloudflare Pages hosting: [0020-cloudflare-pages-hosting.md](./0020-cloudflare-pages-hosting.md)
