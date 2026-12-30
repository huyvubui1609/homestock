# Product Context: Kho Nhà

> Owned by `impeccable` (`init`). Technical name: `homestock`. Sources of truth: [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md), [docs/DECISIONS.md](docs/DECISIONS.md), and [docs/adr/0040-ui-skill-roles-and-design-principles.md](docs/adr/0040-ui-skill-roles-and-design-principles.md).

## Summary

**Kho Nhà** (`homestock`) is a household inventory Progressive Web App (PWA) for families in Vietnam. It tracks household consumables by whole-unit packages, lot expiry dates (including Period After Opening, PAO), storage locations, and who uses each item, while turning low stock directly into a shared realtime shopping list.

The product is built complete for v1.0 before family rollout and architected for multi-household isolation from day one so additional households can sign up later without schema or trust-boundary changes.

## Target Users

- **Primary audience:** Family members in Vietnam (parents, adult children, caregivers) managing everyday household items on phones—often one-handed in kitchens, bathrooms, medicine cabinets, or supermarkets.
- **Secondary personas (tracked as `persons`, not necessarily accounts):** Babies, young children, grandparents who do not use the app, and pets.
- **Roles:** `owner` (one per household), `admin` (manages members, invites, taxonomy), `member` (day-to-day stock and shopping updates), and `viewer` (read-only access to inventory, history, and stats).
- **Network conditions:** Mid-range Android phones, iPhones (installed Home Screen PWAs), and occasional weak/intermittent mobile networks (underground parking, wet markets, supermarkets).

## Core Jobs To Be Done

1. **See what needs action right now** — Surface expired items, items expiring soon (default 7 days), opened items past PAO, low stock, and out-of-stock items immediately on launch ("Cần chú ý").
2. **Record stock changes in one tap** — Consume (`−`) or restock (`+`) whole-unit packages with a 5-second Undo snackbar ("Hoàn tác"), drawing from opened and earliest-expiring lots first.
3. **Track lots, expiry, and prices without friction** — Scan a barcode or add an item once; record brand, size, unit price (integer VND), store, expiry date, and PAO per purchase lot.
4. **Shop together without duplicate buys** — Auto-add items when stock hits minimum threshold, sync the shopping list in realtime, and check off trips directly into purchase records ("Chế độ đi chợ").
5. **Understand household spending and waste** — View monthly, category, and store spending plus most-consumed and most-discarded items.
6. **Keep working on weak networks** — Render cached household state immediately from IndexedDB, queue delta stock mutations locally with idempotent `client_op_id` values, and display pending sync status directly below the header.

## Surface Mode & Principles

- **Primary mode:** **Operate**. Users open Kho Nhà to finish a quick physical-world task and close it. Scanability, muscle memory, predictable navigation, and one-handed ergonomics outweigh decorative expression.
- **Theme:** Light theme only in v1.0, tuned for bright indoor lighting and daylight legibility. All colors flow through semantic tokens so dark mode can be layered later without rewriting components.
- **Language:** Vietnamese UI (default) through `i18next`; English developer documentation, code, tokens, and identifiers.
- **No external runtime leaks:** Self-hosted typography and bundled SVG icons (`lucide-react`); zero third-party font CDNs or tracking pixels.
- **Honesty in UI states:** Always distinguish loading, empty, error (with recovery), disabled, and offline/pending-sync states. Never show invented metrics or fake sample items as real user data.

## Out of Scope for v1.0

- Fractional quantity deductions (whole-unit packages only).
- Private items inside a shared household (household is the trust boundary; see ADR 0031).
- Shared cross-household product catalog (deferred past v1.0).
- Run-out date prediction models (underlying movement data is already captured in v1.0).
- Native app-store builds and Sign in with Apple (PWA only; Email OTP + Google OAuth).
- Multi-currency support (VND integer minor units only in v1.0).
