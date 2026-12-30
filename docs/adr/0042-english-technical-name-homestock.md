# 0042. Adopt English technical name `homestock`

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The user requires every developer-facing name to be English, not only documentation. This covers repository and folder names, package names, slugs, service project names, and code identifiers.

The previous slug `khonha` is a Vietnamese word without diacritics and violates that rule. The local repository folder has already been renamed from `StudioProjects\khonha` to `StudioProjects\homestock`.

This ADR supersedes the technical slug and domain parts of [ADR 0030](./0030-product-name-and-domain.md) and the `khonha` slug clause in the brand bullet of [ADR 0041](./0041-english-for-developer-artifacts.md).

## Decision

- **Technical name / slug:** `homestock` ("household stock"). Use it for the GitHub repo `homestock`, the npm package name `homestock` in `package.json`, the Cloudflare Pages project `homestock`, Supabase projects `homestock-staging` and `homestock-production`, the R2 backup bucket `homestock-backups`, PWA manifest `id`/`short_name` technical fields where not shown to users, CI workflow names, and any future package, module, schema, table, function, bucket, environment variable, or file name. The Storage bucket for item photos is `item-images`.
- **Display name:** keep **Kho Nhà** as end-user app content shown to Vietnamese users (manifest `name`, page title, app UI, emails). Store it only in the Vietnamese locale and the manifest display name. Documentation may mention it as the user-facing brand.
- **Domain:** primary `homestock.app` via Cloudflare Registrar (production `homestock.app`, staging `staging.homestock.app`). Cloudflare Registrar offers wholesale renewal pricing, DNS already lives on Cloudflare alongside Pages, and `.app` enforces HTTPS via HSTS preload. Fallbacks in order:
  1. `homestock.me` via GitHub Student Pack (only if the year-2 renewal price is acceptable).
  2. Another English name chosen at purchase time and recorded in a new ADR.
- **Rollout dependency:** the domain is required before family rollout because Resend needs a verified domain and PWAs are origin-bound (see [ADR 0025](./0025-own-domain-required.md)). M0 and M1 use local Supabase with Mailpit/Inbucket and are not blocked. Availability has not been checked; purchasing the domain is a user action.
- **Naming rule for the future:** every developer-facing name must be English in kebab-case, snake_case, or camelCase per its context. Vietnamese words, even without diacritics (for example `khonha`, `nha`, `kho`), are not allowed in identifiers, package names, file names, branch names, or service resource names.

## Considered options

### Option A: `homestock` (selected)
- **Pros:** short, clear English meaning ("household stock"), fits domains and package names, covers food, cosmetics, and cleaning goods.
- **Cons:** domain availability must still be checked before purchase.

### Option B: Keep `khonha` (rejected)
- **Pros:** no rename needed in existing documentation.
- **Cons:** `khonha` is a Vietnamese word and violates the user's English-only developer naming rule.

### Option C: `kho-nha` (rejected)
- **Pros:** slightly more readable slug than `khonha`.
- **Cons:** still Vietnamese words, so it violates the same rule.

### Option D: Other English names such as `pantry` or `household-inventory` (rejected)
- **Pros:** standard English terms.
- **Cons:** `pantry` is too narrow for cosmetics and cleaning goods; `household-inventory` is too long for domains and package names.

## Consequences

- **Positive:** repo, folder, packages, cloud resources, domains, and docs share one English technical name while keeping the Vietnamese brand for users.
- **Negative:** existing docs had to be updated and the user must check availability and buy `homestock.app`.
- **Risks:** `homestock.app` may already be registered. Mitigation: follow the fallback order above and record any alternate English domain in a new ADR.

## Related

- Supersedes slug and domain parts of: [0030-product-name-and-domain.md](./0030-product-name-and-domain.md)
- Supersedes `khonha` slug clause of: [0041-english-for-developer-artifacts.md](./0041-english-for-developer-artifacts.md)
- Custom domain requirement: [0025-own-domain-required.md](./0025-own-domain-required.md)
- Cloudflare Pages hosting: [0020-cloudflare-pages-hosting.md](./0020-cloudflare-pages-hosting.md)
- OTP auth via Resend: [0012-otp-and-google-auth.md](./0012-otp-and-google-auth.md)
- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 9, 11)
- Decision log: [DECISIONS.md](../DECISIONS.md) (D-079, D-080, D-081)
