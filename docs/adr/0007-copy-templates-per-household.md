# 0007. Copy template sets into each household instead of sharing them

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The new-household wizard aims to get users to roughly 30 items in 3 minutes using preset categories, locations, and common items selected by household profile (baby, pets, makeup, etc.). However, every family needs to rename, reorder, or hide its own categories and locations.

## Decision

Separate read-only template tables (seeded by migrations) from per-household data tables:

- **Shared template tables (read-only for clients):** `category_templates`, `location_templates`, `item_templates`.
- **Household data tables:** `categories`, `locations`, `items`.

When creating a household via the wizard (or quick-adding items from templates), the system **copies** matching template rows into that household's tables. `categories` and `locations` keep a `template_id NULL` column to trace origin for future cross-household statistics or catalog features after v1.0.

After copying, the household has full control to rename, reorder, change icons, or archive its own rows.

## Considered options

### Option A: Copy templates per household (selected)
- **Pros:** renaming or hiding a category in one household never affects another; RLS stays simple because every row in `categories`/`locations` has `household_id`; preserves `template_id` for grouping later if needed.
- **Cons:** adds a few dozen database rows per new household; updates to global templates do not propagate automatically to existing households.

### Option B: Share one global set of `categories` / `locations`
- **Pros:** no duplicated rows; renaming a template applies everywhere at once.
- **Cons:** families cannot edit or remove entries to match their habits; allowing "per-household overrides" would require override tables that complicate queries and RLS far more.

## Consequences

- **Positive:** every household is fully independent; Inventory queries and RLS only filter by `household_id`.
- **Negative:** the onboarding function/transaction must correctly copy the 2-level tree (mapping old `parent_id` values to the new IDs).
- **Risks:** slight database size growth per household (negligible compared with the 1–2 MB/year/household estimate in the spec).

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 4, 7)
- Three classification dimensions: [0006-three-classification-dimensions.md](./0006-three-classification-dimensions.md)
