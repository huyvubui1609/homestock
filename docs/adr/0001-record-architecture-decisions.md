# 0001. Record architecture decisions with ADRs

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The Kho Nhà project has no source code yet, but many architecture, database, security, and infrastructure decisions are already finalized in `PRODUCT_SPEC.md`. As implementation proceeds across milestones (M0 through M5), team members and agents need to know *why* a design was chosen so they do not accidentally break existing constraints.

## Decision

The project uses Architecture Decision Records (ADRs) stored in `docs/adr/`, following [0000-template.md](./0000-template.md).

- **Naming convention:** `NNNN-kebab-case-vietnamese-without-diacritics.md`, numbered sequentially with 4 digits starting from `0001`. (superseded by [ADR 0041](./0041-english-for-developer-artifacts.md))
- **Language:** content and headings in Vietnamese; table, column, function, variable, SQL, and file names in English. (superseded by [ADR 0041](./0041-english-for-developer-artifacts.md))
- **Valid statuses:** `Proposed`, `Accepted`, `Superseded by NNNN`, `Deprecated`.
- **When an ADR is required:**
  - Database schema conventions or core data-writing patterns.
  - Security, authentication, authorization, or sensitive-data storage models.
  - Adding a foundational dependency or a new third-party service.
  - Any decision that is hard to reverse once family members start using the app.
- **Immutability:** do not rewrite an `Accepted` ADR to change its decision. When a change is needed, write a new superseding ADR and update the old ADR's status to `Superseded by NNNN` with a link. Only typo fixes and broken links may be edited directly.

## Considered options

### Option A: Dedicated ADR folder in the repo (selected)
- **Pros:** lives next to the code, keeps git history, is reviewed in PRs, and separates technical rationale from product specification.
- **Cons:** adds the step of creating a file and updating the index for major decisions.

### Option B: Put all rationale in `PRODUCT_SPEC.md`
- **Pros:** only one file to read initially.
- **Cons:** the file keeps growing, makes it hard to track which decisions were superseded, and mixes product requirements with technical details.

### Option C: Store on a wiki or external notes
- **Pros:** easy to edit in a web UI.
- **Cons:** drifts from the code and cannot be read directly by coding agents.

## Consequences

- **Positive:** technical decisions are traceable, easy to review across M0–M5, and prevent repeated debates.
- **Negative:** requires maintaining the index table in [README.md](./README.md) whenever an ADR is added or superseded.
- **Risks:** ADRs can go stale if a developer changes the architecture in a PR without writing a new ADR. Mitigation: include an ADR check in the PR review workflow.

## Related

- ADR template: [0000-template.md](./0000-template.md)
- ADR index: [README.md](./README.md)
- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md)
- English for developer artifacts (supersedes naming and language rules): [0041-english-for-developer-artifacts.md](./0041-english-for-developer-artifacts.md)
