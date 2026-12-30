# Design System Research — Kho Nhà

> Reference research input created in M0 per [ADR 0040](../../adr/0040-ui-skill-roles-and-design-principles.md). This document informs `hallmark` and `design-system` decisions; **it does not define official production tokens**. The canonical token definitions live in [src/styles/tokens.css](../../../src/styles/tokens.css) and [DESIGN.md](../../../DESIGN.md).

## 1. Domain & Usage Context

- **Product type:** Operational household inventory utility (Operate mode), mobile-first PWA.
- **Primary environment:** Bright indoor home lighting (kitchens, bathrooms, utility areas) and supermarket aisles with overhead fluorescent lighting.
- **Interaction posture:** Frequently one-handed on 375–430 px phone screens, holding an item or shopping basket with the other hand.
- **Desktop role:** Secondary review/management surface (≥ 1024 px) for organizing categories, reviewing spending statistics, and managing household members/invites.

## 2. Color & Contrast Standards (WCAG 2.2 AA)

Floor requirements inherited from `AGENTS.md` and `ui-ux-pro-max` priority rules:

| Element Role | Minimum Contrast Ratio | Notes |
| --- | --- | --- |
| Normal text and placeholder text | ≥ 4.5:1 | Applies to body copy, nav labels, status badge text, secondary metadata, and input placeholders. |
| Large text (≥ 18 pt / 24 px, or ≥ 14 pt / 18.67 px bold) | ≥ 3.0:1 | Headings and prominent numeric counters. |
| Meaningful icons and interactive control boundaries | ≥ 3.0:1 | Applies to input borders, button outlines, focus rings, and standalone status icons. |
| Decorative dividers | No hard minimum, remain perceptible | Used only for hairline structural separation alongside spacing. |

**Non-color status rule:** Color must never convey state alone. Every one of the six Kho Nhà item statuses combines **color + `lucide-react` icon + Vietnamese label**:

- Expired ("đã hết hạn"): danger hue + `AlertOctagon` icon + label
- Expiring soon ("sắp hết hạn"): warning hue + `Clock` icon + label
- Open ("đang mở"): info hue + `PackageOpen` icon + label
- Low stock ("sắp hết hàng"): warning hue + `TrendingDown` icon + label
- Out of stock ("đã hết"): danger hue + `PackageX` icon + label
- Pending sync ("đang chờ gửi"): muted slate-green hue + `CloudUpload` icon + label

**Light-surface direction:** Avoid stark `#000000` / `#FFFFFF` extremes. Subtle warm-cool botanical neutrality (emerald-tinted neutrals) keeps bright-screen glare low while maintaining strong hierarchy against calm utility accents.

## 3. Touch Targets & One-Handed Ergonomics

| Rule | Standard | Rationale |
| --- | --- | --- |
| Minimum interactive target | ≥ 44 × 44 CSS px | Stricter than WCAG 2.2 AA SC 2.5.8 (24 × 24 CSS px); accommodates thumb taps while moving or holding groceries. |
| Minimum spacing between adjacent targets | ≥ 8 CSS px (`0.5rem`) | Prevents accidental taps on compact 5-tab navigation bars and `−` / `+` stock stepper buttons. |
| Narrow-phone arithmetic check (320 px) | `5 × 44 + 4 × 8 + 2 × 8 = 268 px` | Leaves 52 px headroom for responsive label breathing room across a 5-tab bottom bar. |
| Safe-area compliance | `env(safe-area-inset-bottom)` / `top` | Prevents bottom nav and floating actions from colliding with iOS Home Indicator or display cutouts. |
| Primary action zone | Lower thumb zone (bottom nav + FAB) | Frequent actions (`Add`, `Scan`, top-level tabs) stay within easy one-handed reach on mobile. |

## 4. Typography Scale & Vietnamese Diacritic Handling

Vietnamese typography requires generous vertical metrics to prevent stacked diacritics (e.g., `ể`, `ữ`, `ậ`, `ồ`) from clipping or colliding across wrapped lines.

- **Candidate primary font:** **Be Vietnam Pro** (purpose-built for Vietnamese proportions and stacked diacritics; clean geometric-humanist sans, good small-size legibility).
- **Fallback stack:** `Inter`, system UI sans (`system-ui`, `-apple-system`, `Segoe UI`, `Roboto`, `sans-serif`).
- **Hosting policy:** Self-hosted `.woff2` only (no Google Fonts CDN requests per ADR 0040).
- **Tabular numerals:** Enable `font-variant-numeric: tabular-nums` on quantities, prices (VND), dates, and counters so live updates and list columns never jitter horizontally.
- **Mobile input floor:** Body copy and form inputs strictly ≥ 16 px (`1rem`) to prevent iOS Safari auto-zoom on focus.
- **Line heights:** 1.5 for running body prose, 1.35 for compact UI lists and labels, 1.2–1.25 for headings (never under 1.15 for Vietnamese display text so stacked marks stay clear).
- **Scale steps:**

| Token Role | Size | Line Height | Weight | Usage |
| --- | --- | --- | --- | --- |
| Nav label / compact metadata | `0.75rem` (12 px) | 1.3 | 500 | 5-tab bottom nav labels, compact captions (never below 11 px). |
| Secondary UI / badges / buttons (sm) | `0.875rem` (14 px) | 1.4 | 500–600 | Status badges, sync banner, sidebar/desktop nav, helper text. |
| Body / inputs / primary controls | `1rem` (16 px) | 1.5 | 400–600 | Base body text, form fields, buttons, list item titles. |
| Card / section subhead | `1.125rem` (18 px) | 1.35 | 600 | Empty-state headings, item detail groups. |
| Page title (`h2`) | `1.25rem`–`1.5rem` (20–24 px) | 1.25 | 600–700 | Active screen heading. |
| App brand title (`h1`) | `1.125rem`–`1.25rem` (18–20 px) | 1.25 | 700 | Header wordmark ("Kho Nhà"). |

## 5. Navigation, Layout & Feedback Conventions

- **Bottom navigation cap:** 5 top-level destinations max (`Needs attention`, `Inventory`, `Shopping`, `Stats`, `Household`) — matches mobile OS guidelines and ADR 0040.
- **Responsive switch:** Single semantic `<nav>` landmark shifts from sticky bottom bar on `< 1024px` to persistent left sidebar (`240px`) on `>= 1024px`.
- **Single-scroll safety:** `overflow-x: clip` on `html` and `body`; avoid `100vw`; cap desktop reading/content width so gutters grow gracefully at 1920 px.
- **Floating actions:** Two quick-access actions (`Add` / "Thêm", `Scan` / "Quét") limited to `Needs attention` and `Inventory` tabs where intake happens most frequently.
- **Pending-sync indicator:** Persistent, unobtrusive banner directly beneath the header showing offline status and queued operation count (`role="status"`, `aria-live="polite"`), never blocking navigation.
- **Feedback cadence:** Cached data first, skeletons only on cold empty cache, spinners only inside submitting buttons, 5-second Undo snackbar for reversible stock deltas, confirmation dialogs only for irreversible destructive actions.
- **Motion discipline:** 150–250 ms state transitions only (`color`, `background-color`, `border-color`, `transform`, `opacity`). Never use `transition: all` or animate layout dimensions. Honor `prefers-reduced-motion: reduce`.
