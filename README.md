# Kho Nhà

Progressive Web App (PWA) for household inventory management: whole-unit package tracking, expiry and period-after-opening (PAO) tracking, stock movement history, realtime shopping list, web push reminders, and spending statistics. Opens on weak networks with cached data and queues offline actions for automatic replay.

The user-facing display name is **Kho Nhà**; the technical name is `homestock` (planned domain `homestock.app`; see [DECISIONS.md](docs/DECISIONS.md) and [ADR 0042](docs/adr/0042-english-technical-name-homestock.md)).

Language policy: all developer-facing docs, code, comments, and commits are English; end-user app content is Vietnamese (see [ADR 0041](docs/adr/0041-english-for-developer-artifacts.md)).

## Status

Active — **v1.0.0 Ready & Deployed**
- **Live PWA:** [https://homestock-7gx.pages.dev](https://homestock-7gx.pages.dev)
- **GitHub Repository:** [https://github.com/huyvubui1609/homestock](https://github.com/huyvubui1609/homestock)
- **Family Rollout:** All core milestones (**M0 Foundation** through **M5 Hardening**) are fully implemented, verified via GitHub Actions CI (Vitest, Playwright WebKit/Chromium, pgTAP, TypeScript, ESLint), and live in production staging.

## Quick links

- [Live Application (PWA)](https://homestock-7gx.pages.dev)
- [A4 Onboarding Infographic (Poster)](https://homestock-7gx.pages.dev/user-journey-a4.png) — Visual guide for non-tech family members
- [Family User Guide (Tiếng Việt)](docs/USER_GUIDE_VI.md) — Step-by-step walkthrough for daily household usage
- [Architecture Report](graphify-out/GRAPH_REPORT.md) & [Interactive Knowledge Graph](graphify-out/graph.html) — Structural analysis and module dependencies

## Milestone summary

| Milestone | Scope | Status |
|---|---|---|
| **M0 Foundation** | PWA shell, 3-layer design tokens, Supabase schema, RLS baseline, CI/CD pipeline | Done |
| **M1 Accounts & households** | Email OTP & Google OAuth, multi-household isolation, role RBAC (`owner`, `admin`, `member`, `viewer`), SHA-256 invite links | Done |
| **M2 Inventory** | Stock RPCs (`purchase`, `consume`, `open`, `discard`, `adjust`, `undo`), PAO/expiry tracking, barcode scanner, offline queue replay | Done |
| **M3 Shopping** | Realtime collaborative shopping list, auto-replenishment triggers, shopping mode with multi-item receipt logging | Done |
| **M4 Reminders & statistics** | Web Push service worker integration, spending analytics, category charts, household activity feed | Done |
| **M5 Hardening** | Security audits, offline queue edge-case hardening, account deletion cascade, UX copy polish, A4 onboarding infographic | Done |

## Codebase intelligence

This repository is continuously indexed for fast, token-efficient developer & AI agent navigation:
- **Symbol Navigation (CodeGraph):** Local AST index in `.codegraph/`. Query with `codegraph explore "<symbol>"` for verbatim source and dynamic call paths without mass grepping.
- **Architecture & Dependencies (Graphify):** Knowledge graph in `graphify-out/` (1,600+ nodes, 3,000+ edges, 100+ communities). Explore [GRAPH_REPORT.md](graphify-out/GRAPH_REPORT.md) or open [graph.html](graphify-out/graph.html) in any browser.

## Documentation

- [Family User Guide (Tiếng Việt)](docs/USER_GUIDE_VI.md) — Hướng dẫn sử dụng Kho Nhà
- [Product specification](docs/PRODUCT_SPEC.md) — v1.0 scope, roles, database design, security, M0–M5 roadmap
- [Decision log](docs/DECISIONS.md) — consolidated log of all confirmed product and technical decisions
- [Docs index](docs/README.md)
- [System architecture](docs/ARCHITECTURE.md)
- [Glossary](docs/GLOSSARY.md)
- [Open questions](docs/OPEN_QUESTIONS.md)
- [Architecture Decision Records (ADRs)](docs/adr/README.md)
- [Agent instructions (AGENTS.md)](AGENTS.md) — Mandatory agent operating rules and skills

## Tech stack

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
