# 0008. Count stock quantities as integer packages

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

In daily family life, people usually only need to know "2 bottles of shampoo and 3 packs of diapers left", not exact milliliters or grams after each use. Input friction directly determines whether the whole household keeps using the app over time.

## Decision

Count stock quantities (`items.quantity`, `stock_lots.quantity`, `shopping_list_items.quantity`, `stock_movements.delta`) by **package unit** (`unit_label`, e.g., bottle / "chai", pack / "gói", box / "hộp", tube / "tuýp"...) as **integers** (`INT`, constrained `>= 0` for on-hand stock).

Each package's volume or weight (for example `650`, `'ml'`) is stored separately in optional columns `size_value NUMERIC NULL` and `size_unit NULL` on `items` (and can be overridden on `stock_lots` when buying a different pack size). These columns are for display and unit-price calculations (e.g., VND/ml), never for fractional stock deduction.

## Considered options

### Option A: Integer package counts (selected)
- **Pros:** one-tap actions (**−** / **+**), no estimating remaining amounts, easy sync without rounding bugs when two people tap consume at once; accurate enough to auto-add to the shopping list.
- **Cons:** does not show mid-package depletion (for example, an 80%-used bottle still reads as 1 bottle).

### Option B: Floating-point / continuous weight or volume tracking (ml, g, %)
- **Pros:** exact remaining amount and finer consumption tracking.
- **Cons:** forces users to estimate or enter numbers after every use; adds friction that drives family members away; introduces rounding errors and unit-conversion complexity.

## Consequences

- **Positive:** fast phone UX, simple lot and stock-deduction logic, consistent with the **Open one** action (UI: "Mở 1 cái").
- **Negative:** for long-lasting items (large bottles), restock alerts depend on `min_quantity` rather than the percentage left in an opened bottle.
- **Risks:** users who want to track how low an opened bottle is will not see a percentage; v1.0 partially addresses this with the opened-lot state and period after opening (see ADR 0009).

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 1, 5, 7)
- Lots and expiry: [0009-lots-and-expiry.md](./0009-lots-and-expiry.md)
