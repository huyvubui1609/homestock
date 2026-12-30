# Kho Nhà

Progressive Web App (PWA) for household inventory management: whole-unit package tracking, expiry and period-after-opening (PAO) tracking, stock movement history, realtime shopping list, web push reminders, and spending statistics. Opens on weak networks with cached data and queues offline actions for automatic replay.

The user-facing display name is **Kho Nhà**; the technical name is `homestock` (planned domain `homestock.app`; see [DECISIONS.md](docs/DECISIONS.md) and [ADR 0042](docs/adr/0042-english-technical-name-homestock.md)).

Language policy: all developer-facing docs, code, comments, and commits are English; end-user app content is Vietnamese (see [ADR 0041](docs/adr/0041-english-for-developer-artifacts.md)).

## Status

Documentation phase only. No application code or Supabase configuration exists yet.
Next milestone: **M0 Foundation** per section 10 of [PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md).

## Documentation

- [Product specification](docs/PRODUCT_SPEC.md) — v1.0 scope, roles, database design, security, M0–M5 roadmap.
- [Decision log](docs/DECISIONS.md) — consolidated log of all confirmed decisions.
- [Docs index](docs/README.md)
- [System architecture](docs/ARCHITECTURE.md)
- [Glossary](docs/GLOSSARY.md)
- [Open questions](docs/OPEN_QUESTIONS.md)
- [Architecture Decision Records (ADRs)](docs/adr/README.md)
- [Agent instructions](AGENTS.md)

## Planned stack

| Layer | Choice |
|---|---|
| Language | TypeScript strict |
| UI | React, Vite, Tailwind CSS, shadcn/ui (Radix) |
| Routing and data | TanStack Router, TanStack Query (IndexedDB persistence) |
| Forms and validation | React Hook Form, Zod (shared schemas) |
| PWA | `vite-plugin-pwa` in `injectManifest` mode |
| Barcode scanning | `barcode-detector` polyfill (Chrome API / ZXing WebAssembly) |
| i18n | i18next (Vietnamese default) |
| Backend | Supabase (Postgres, Auth, RLS, Storage, Realtime, Edge Functions, `pg_cron`) |
| Email | Resend via SMTP |
| Error tracking | Sentry |
| Hosting and CI/CD | Cloudflare Pages, GitHub Actions |
| Testing | Vitest + Testing Library, Playwright (Chromium + WebKit), pgTAP |
| Migrations | Supabase CLI |
