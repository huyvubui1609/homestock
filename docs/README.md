# Kho Nhà project documentation

The `docs/` directory holds the product specification, architecture overview, glossary, open questions, and Architecture Decision Records (ADRs).

Language policy: all developer-facing docs, code, comments, and commits are English; end-user app content is Vietnamese (see [ADR 0041](./adr/0041-english-for-developer-artifacts.md)).

## Document index

- [USER_GUIDE_VI.md](./USER_GUIDE_VI.md) — Vietnamese end-user manual for family onboarding and daily workflows.
- [user-journey-a4.png](./user-journey-a4.png) ([HTML source](./user-journey-infographic.html)) — A4 User Journey Infographic Poster for new family members.
- [PRODUCT_SPEC.md](./PRODUCT_SPEC.md) — Product specification v1.0 (source of truth for scope, schema, infrastructure, and the M0–M5 roadmap).
- [DECISIONS.md](./DECISIONS.md) — Consolidated log of all confirmed product, technical, and workflow decisions.
- [ARCHITECTURE.md](./ARCHITECTURE.md) — One-page architecture overview: components, diagram, main data flows, and trust boundaries.
- [GLOSSARY.md](./GLOSSARY.md) — Domain glossary mapping English code/DB identifiers to Vietnamese UI terms.
- [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md) — Index of resolved topics, user actions, and milestone verification checks.
- [reviews/2026-12-30-supabase-security-review.md](./reviews/2026-12-30-supabase-security-review.md) — Review of database design, RLS, Supabase security, and v1.0 simplicity.
- [adr/README.md](./adr/README.md) — Index of all Architecture Decision Records (ADRs) and instructions for adding new ones.
- [../graphify-out/GRAPH_REPORT.md](../graphify-out/GRAPH_REPORT.md) — Automated macro-architecture graph report and module dependency analysis.

## Reading order for newcomers

1. For end users / family members: Read [USER_GUIDE_VI.md](./USER_GUIDE_VI.md) and review [user-journey-a4.png](./user-journey-a4.png).
2. For developers: Read [PRODUCT_SPEC.md](./PRODUCT_SPEC.md) for scope, concepts, and the M0–M5 roadmap.
3. Read [DECISIONS.md](./DECISIONS.md) for a quick view of all confirmed decisions.
4. Read [GLOSSARY.md](./GLOSSARY.md) to use consistent domain terms and English identifiers.
5. Read [ARCHITECTURE.md](./ARCHITECTURE.md) and inspect [GRAPH_REPORT.md](../graphify-out/GRAPH_REPORT.md) for the overall system and trust boundaries.
6. Check [adr/README.md](./adr/README.md) when you need the rationale behind a specific decision (schema, RLS, stock, weak networks, auth, deployment).
7. Check [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md) for remaining user actions and milestone verification checks.
