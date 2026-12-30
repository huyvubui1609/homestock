# 0006. Classify items along 3 independent dimensions

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

In a real household, the same type of item can live in multiple places and serve different people. For example: shampoo in the main bathroom just for Dad, body wash in the guest bathroom for the whole household, and bandages in the medicine cabinet for Baby. Combining everything into a single folder tree would force duplicate categories or make filtering by person impossible.

## Decision

Each item in `items` is classified along 3 completely independent dimensions:

1. **Category (`categories`):** answers "what kind". Designed as a 2-level tree via `parent_id NULL`, with `sort_order` for ordering.
2. **Location (`locations`):** answers "where stored". One-to-many relation (`items.location_id NULL`), with `sort_order`.
3. **Person (`persons` via join table `item_persons`):** answers "who it is for". An item can link to multiple people (foreign keys via `item_persons(item_id, person_id, household_id)`). No rows in `item_persons` means the item is for **the whole household**.

`persons` is separate from `household_members`: the optional `linked_user_id NULL` column lets a person link to a login account when needed, while still tracking people who do not use the app (babies, grandparents, pets).

## Considered options

### Option A: 3 independent dimensions (selected)
- **Pros:** flexible filtering and grouping by category, location, or person without duplicating categories; supports babies and pets through `persons`.
- **Cons:** adds the `item_persons` join table and requires keeping filters in sync across all 3 dimensions in the UI.

### Option B: A single classification tree (mixing rooms and item types)
- **Pros:** fewer tables in the schema.
- **Cons:** forces users to group either by room or by type; cannot accurately ask for "all items for Baby" or "every shampoo in the house".

### Option C: Free-form tag system
- **Pros:** most flexible.
- **Cons:** prone to typos and duplicate tags, hard to seed templates during onboarding, and hard to group spending by category in statistics.

## Consequences

- **Positive:** the Inventory screen can group and filter along all 3 dimensions; spending statistics by category are clear; the model fits households with young children and pets.
- **Negative:** must ensure `item_persons` carries the same `household_id` as both `item` and `person` so two households can never be linked across boundaries (enforced by constraints or RLS).
- **Risks:** the add-item UI could feel cluttered if all 3 dimensions were required. Mitigation: require only category; location and person are optional (defaulting to the whole household).

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 2, 4, 5, 7)
- Copy templates per household: [0007-copy-templates-per-household.md](./0007-copy-templates-per-household.md)
