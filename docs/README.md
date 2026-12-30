# Kho Nhà project documentation

The `docs/` directory holds the product specification, architecture overview, glossary, open questions, and Architecture Decision Records (ADRs).

Language policy: all developer-facing docs, code, comments, and commits are English; end-user app content is Vietnamese (see [ADR 0041](./adr/0041-english-for-developer-artifacts.md)).

## Document index

- [PRODUCT_SPEC.md](./PRODUCT_SPEC.md) — Product specification v0.3 (source of truth for scope, schema, infrastructure, and the M0–M5 roadmap).
- [DECISIONS.md](./DECISIONS.md) — Consolidated log of all confirmed product, technical, and workflow decisions.
- [ARCHITECTURE.md](./ARCHITECTURE.md) — One-page architecture overview: components, diagram, main data flows, and trust boundaries.
- [GLOSSARY.md](./GLOSSARY.md) — Domain glossary mapping English code/DB identifiers to Vietnamese UI terms.
- [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md) — Index of resolved topics, user actions, and milestone verification checks.
- [reviews/2026-12-30-supabase-security-review.md](./reviews/2026-12-30-supabase-security-review.md) — Review of database design, RLS, Supabase security, and v1.0 simplicity.
- [adr/README.md](./adr/README.md) — Index of all Architecture Decision Records (ADRs) and instructions for adding new ones.

## Reading order for newcomers

1. Read [PRODUCT_SPEC.md](./PRODUCT_SPEC.md) for scope, concepts, and the M0–M5 roadmap.
2. Read [DECISIONS.md](./DECISIONS.md) for a quick view of all confirmed decisions.
3. Read [GLOSSARY.md](./GLOSSARY.md) to use consistent domain terms and English identifiers.
4. Read [ARCHITECTURE.md](./ARCHITECTURE.md) for the overall system and trust boundaries.
5. Check [adr/README.md](./adr/README.md) when you need the rationale behind a specific decision (schema, RLS, stock, weak networks, auth, deployment).
6. Check [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md) for remaining user actions and milestone verification checks.
