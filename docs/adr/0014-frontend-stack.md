# 0014. Frontend tech stack

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The frontend needs to feel smooth like a mobile app on Android/iOS, support fast data-entry forms, share validation between forms and the mutation queue, cache data to IndexedDB, meet accessibility standards, and be ready for localization (Vietnamese default, English added later).

## Decision

Standardize on this frontend stack:

- **Language:** TypeScript in `strict` mode.
- **Framework and build:** React + Vite.
- **Styling and UI:** Tailwind CSS + `shadcn/ui` (Radix UI primitives with built-in accessibility).
- **Routing and data:** TanStack Router + TanStack Query (with cache persisted to IndexedDB).
- **Forms and validation:** React Hook Form + Zod; share Zod schemas to validate data across layers.
- **Internationalization (i18n):** `i18next`, with Vietnamese as the default UI language. Every user-facing string goes through i18n so English can be added after v1.0.

## Considered options

### Option A: React + Vite + TanStack + shadcn/ui + RHF/Zod + i18next (selected)
- **Pros:** mature ecosystem, lightweight static SPA/PWA build, no SSR server required, strong type safety across router/query/form/schema, solid accessibility from Radix.
- **Cons:** combining several libraries requires structural discipline starting in M0.

### Option B: Next.js / SSR meta-framework
- **Pros:** built-in routing, SEO optimization, and server components.
- **Cons:** the app sits behind sign-in, so it needs neither SEO nor server rendering; static hosting on Cloudflare Pages is simpler and cheaper.

### Option C: Less common UI framework or heavy component suite (MUI/Ant Design)
- **Pros:** includes complex widgets out of the box (data grids, etc.).
- **Cons:** heavier bundle for weak-network PWAs and harder to style cleanly for phone screens; `shadcn/ui` keeps component source in the repo so we take only what we need.

## Consequences

- **Positive:** compact static bundle, all forms and RPC data pass through strict TypeScript + Zod, easy to add English later.
- **Negative:** every new UI string must be added to translation files from day one instead of hardcoded in JSX.
- **Risks:** misconfiguring Vite/TanStack Router with the service worker can break deep-route reloads; configure SPA fallback on Cloudflare Pages (see ADR 0020) and verify with Playwright.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 5, 8)
- Weak-network strategy: [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
- PWA bundling: [0015-pwa-inject-manifest.md](./0015-pwa-inject-manifest.md)
- Cloudflare Pages hosting: [0020-cloudflare-pages-hosting.md](./0020-cloudflare-pages-hosting.md)
- Supplemented by: [ADR 0040](./0040-ui-skill-roles-and-design-principles.md)
