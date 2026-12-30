# 0041. Use English for developer artifacts

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The user decided that app content shown to end users must stay Vietnamese, while every developer artifact must be written in English. Previously, ADR 0001 (`0001-record-architecture-decisions.md`) and decision D-075 specified Vietnamese for `docs/` and `README.md` with kebab-case Vietnamese ADR filenames without diacritics. ADR filenames were renamed to English slugs in commit `7049a30`.

This ADR supersedes the naming and language bullets of ADR 0001 and decision D-075.

## Decision

Adopt a strict split between developer artifacts and end-user app content:

- **Developer artifacts are English:** all documentation (`docs/`, `README.md`, `AGENTS.md`, ADRs, reviews, glossary), source code, comments, identifiers, file names, commit messages, PR text, and test names use American English.
- **App content stays Vietnamese:** text that end users see in the app (UI labels, buttons, messages, notification text, emails, seed template names such as categories, locations, and items, and onboarding copy) remains Vietnamese. It lives in `i18next` locale files (Vietnamese default) and seed data, never hard-coded in components.
- **Quoted app content in docs:** when documentation must reference app text, state the English meaning followed by the exact Vietnamese UI string, for example `the **Open one** action (UI: "Mở 1 cái")` or `the **Needs attention** home screen (UI: "Cần chú ý")`. Keep Vietnamese search examples as data examples, for example searching `dau goi` matches `"Dầu gội"`.
- **Brand name:** keep the product name **Kho Nhà** as is, with slug `khonha` (slug superseded by [ADR 0042](./0042-english-technical-name-homestock.md)).
- **ADR naming:** name new ADR files `NNNN-kebab-case-english.md`, numbered sequentially starting from `0001`.

## Considered options

### Option A: English for developer artifacts, Vietnamese for app content (selected)
- **Pros:** aligns docs with code, tooling, agents, and future contributors; keeps the app natural for Vietnamese-speaking households; single source of truth for each surface.
- **Cons:** requires a one-time translation of existing Vietnamese docs and discipline to keep quoted UI text out of technical identifiers.

### Option B: Keep Vietnamese docs (rejected)
- **Pros:** avoids translating existing documentation.
- **Cons:** conflicts with the user's decision; tooling, AI agents, and future contributors primarily work in English.

### Option C: Maintain bilingual docs (rejected)
- **Pros:** readable in both languages.
- **Cons:** doubles maintenance effort and invites drift between the two versions.

## Consequences

- **Positive:** docs, ADRs, reviews, code, and git history share one language, lowering friction for tooling, agents, and contributors.
- **Negative:** existing Vietnamese documentation had to be translated; contributors must distinguish quoted UI strings from developer prose.
- **Risks:** Vietnamese text may leak into code identifiers, comments, file names, or commit messages. Mitigation: enforce the rule in `AGENTS.md` and check during code review that Vietnamese appears only in locale files, seed data, brand name **Kho Nhà**, and quoted UI strings or data examples in docs.

## Related

- Supersedes naming and language bullets of: [0001-record-architecture-decisions.md](./0001-record-architecture-decisions.md)
- ADR template: [0000-template.md](./0000-template.md)
- ADR index: [README.md](./README.md)
- Decision log: [DECISIONS.md](../DECISIONS.md) (supersedes D-075, recorded as D-077)
- Agent rules: [AGENTS.md](../../AGENTS.md)
- Technical name and slug: [0042-english-technical-name-homestock.md](./0042-english-technical-name-homestock.md)
