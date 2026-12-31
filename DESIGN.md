# Design System — Kho Nhà

> Single source of truth for Kho Nhà (`homestock`) visual design, split into two strictly owned sections per [ADR 0040](docs/adr/0040-ui-skill-roles-and-design-principles.md). Each skill edits only its own section; when two guidelines conflict, the stricter standard wins.

## Direction

> Owned by `hallmark`. Sets initial design direction from [PRODUCT.md](PRODUCT.md) and [docs/design/research/design-system-research.md](docs/design/research/design-system-research.md).

- **Genre & Mode:** Operational utility (`Operate` mode, `modern-minimal` restraint). Clarity, fast scanning, and thumb ergonomics outrank visual spectacle.
- **Visual Argument:** A household pantry app should feel like a calm, well-lit shelf label system—quiet paper-like surfaces, crisp emerald-ink hierarchy, and unmistakable status signals—never a noisy marketing dashboard.
- **Theme (v1.0):** Light theme only. Neutral surfaces carry a subtle botanical-emerald chroma tint (`#F5F7F4` canvas, `#FCFDFB` surface, `#ECEFE9` subtle plane) paired with deep slate-green ink (`#181F1A`) and one primary emerald accent (`#0D6B4F`). Semantic names ensure dark mode can be added later without editing components.
- **Material Contrast & Depth:** Separation uses hairline borders (`#D5DCD6`) and tonal surface steps rather than heavy drop shadows. Only floating action buttons and transient overlays carry an offset soft shadow.
- **Clean Density & No AI Slop:**
  - Zero purple-to-blue or chromatic glow gradients.
  - Zero nested cards inside cards (one containment level maximum).
  - Zero decorative emojis; icons come exclusively from `lucide-react` in a consistent 2 px stroke style.
  - Zero eyebrow/kicker labels above headings and zero tracked all-caps small labels.
  - Zero middle-dot-joined meta strings or arrows glued onto link text.
  - Zero `transition: all` or animated width/height/top/left properties.
- **Typography:** Single sans family—**Be Vietnam Pro** primary (tuned for Vietnamese diacritic stacking and small-size legibility) with **Inter** and platform system sans fallbacks. Be Vietnam Pro and Inter are bundled as local WOFF2 assets under `public/fonts/` with Vietnamese and Latin subsets (no Google Fonts CDN requests). Enable `tabular-nums` for quantities, VND prices, dates, and sync counts. Body and form inputs stay strictly ≥ 16 px (`1rem`) on mobile to prevent iOS auto-zoom.
- **Layout Rhythm:**
  - Mobile (`< 1024 px`): single-column flow, sticky top header (`Kho Nhà` + household switcher), inline pending-sync banner directly beneath header, sticky 5-tab bottom navigation honoring safe-area insets, and floating `Add` / `Scan` actions on Needs attention and Inventory screens.
  - Desktop (`>= 1024 px`): single semantic `<nav>` shifts to a fixed-width (`240 px`) left sidebar while the main column stays capped at `1024 px` (`max-w-5xl`) with balanced horizontal gutters.
  - `overflow-x: clip` on both `html` and `body`; never `100vw`.
- **Motion:** Functional state transitions only (`150 ms` fast, `200 ms` base, `250 ms` slow), using smooth ease-out. Focus rings (`:focus-visible`) appear instantly. All transitions collapse cleanly under `prefers-reduced-motion: reduce`.
- **CSS Stamp:** Source file [src/styles/tokens.css](src/styles/tokens.css) starts with the Hallmark stamp comment and pre-emit critique line (stripped by the build minifier in release bundles).

```css
/* Hallmark · v2.0.0 · genre: modern-minimal · scope: app · mode: operate · theme: custom (calm botanical pantry) · font: Be Vietnam Pro / Inter */
/* Hallmark · pre-emit critique: P5 H5 E4 S5 R5 V4 · weakest: E, self-hosted woff2 files not yet bundled (shortcut logged until asset step) */
```

---

## Tokens and components

> Structured by `design-system`; updated by `impeccable document`. Source of truth: [src/styles/tokens.css](src/styles/tokens.css), mapped into Tailwind v4 `@theme` inside [src/index.css](src/index.css).

### 1. Three-Layer Token Architecture

```text
Layer 1: Primitive (--primitive-*)  -> raw neutral/hue ramps, scales, radii, motion
Layer 2: Semantic  (--color-*, --space-*, --radius-*, --text-*, --duration-*) -> purpose aliases
Layer 3: Component (--button-*, --header-*, --banner-*, --nav-*, --sidebar-*, --card-*, --fab-*)
```

Components consume semantic or component tokens (via Tailwind `@theme` utilities or CSS custom properties). Never hardcode raw hex colors or pixel touch-target literals inside feature components.

#### Key Semantic Color Tokens & Verified Contrast (WCAG 2.2 AA)

| Token | Value | Role | Verified Ratio |
| --- | --- | --- | --- |
| `--color-bg` | `#F5F7F4` | App canvas | — |
| `--color-surface` | `#FCFDFB` | Header, nav bar, sidebar, cards | — |
| `--color-surface-subtle` | `#ECEFE9` | Subtle banners, hover planes, empty-state icon disk | — |
| `--color-text-primary` | `#181F1A` | Headings, body text, primary labels | `15.60:1` on bg, `16.47:1` on surface |
| `--color-text-secondary` | `#49544C` | Supporting copy, inactive nav labels | `7.34:1` on bg, `7.75:1` on surface |
| `--color-text-muted` | `#566159` | Placeholders, helper text, tertiary metadata | `6.00:1` on bg, `6.33:1` on surface |
| `--color-border` | `#D5DCD6` | Decorative hairlines and dividers | — |
| `--color-border-strong` | `#6B766E` | Interactive control borders | `4.39:1` on bg, `4.63:1` on surface |
| `--color-accent` | `#0D6B4F` | Primary action fill, active nav indicator | `6.37:1` on surface |
| `--color-accent-hover` | `#09553E` | Primary action hover fill | `8.65:1` with `--color-on-accent` |
| `--color-accent-active` | `#074230` | Primary action pressed fill | `> 10:1` with `--color-on-accent` |
| `--color-accent-soft` | `#E6F2EC` | Active nav pill / subtle accent fill | `8.46:1` with `--color-accent-text` |
| `--color-on-accent` | `#FCFDFB` | Text/icons on `--color-accent` | `6.37:1` |
| `--text-on-danger` | `#FFFFFF` | Text/icons on `--color-danger` (`#B4233B`), Tailwind class `text-on-danger` | `6.47:1` |
| `--color-focus-ring` | `#0D6B4F` | Instant `:focus-visible` outline (`2 px`, offset `2 px`) | `6.03:1` on bg |

#### Semantic Status Tokens (Always Color + Icon + Text)

| Item Status | Vietnamese UI | Hue Family | Icon (`lucide-react`) | Text on Soft | Icon on Soft |
| --- | --- | --- | --- | --- | --- |
| `expired` | "đã hết hạn" | Danger (rose) | `AlertOctagon` | `#8C1D2E` / `#FCEBEE` (`7.83:1`) | `#B4233B` (`5.63:1`) |
| `expiring_soon` | "sắp hết hạn" | Warning (amber) | `Clock` | `#7A4206` / `#FDF3E1` (`7.31:1`) | `#A35A08` (`4.74:1`) |
| `open` | "đang mở" | Info (sky) | `PackageOpen` | `#0B4F78` / `#E6F2FA` (`7.67:1`) | `#0F6A9E` (`5.16:1`) |
| `low_stock` | "sắp hết hàng" | Warning (amber) | `TrendingDown` | `#7A4206` / `#FDF3E1` (`7.31:1`) | `#A35A08` (`4.74:1`) |
| `out_of_stock` | "đã hết" | Danger (rose) | `PackageX` | `#8C1D2E` / `#FCEBEE` (`7.83:1`) | `#B4233B` (`5.63:1`) |
| `pending_sync` | "đang chờ gửi" | Neutral slate-green | `CloudUpload` | `#3F4A42` / `#ECEFE9` (`7.97:1`) | `#49544C` (`> 6:1`) |

Success confirmations (e.g., synced state, completed restock) use `--color-success*` (`#0B5736` on `#E8F4ED`, `7.65:1`).

#### Core Component & Ergonomic Tokens

- `--touch-target-min: 2.75rem` (`44 px`)
- `--touch-target-gap: 0.5rem` (`8 px`)
- `--header-height: 3.5rem` (`56 px`)
- `--nav-height: 4rem` (`64 px`)
- `--sidebar-width: 15rem` (`240 px`)
- `--content-max-width: 64rem` (`1024 px`)
- `--radius-control: 0.5rem` (`8 px`)
- `--radius-card: 0.75rem` (`12 px`)
- `--radius-pill: 9999px`

### 2. Component State Matrices

#### Primary Button & Floating Action Button (Add / Scan)

| State | Background | Text / Icon | Border | Shadow | Cursor / Behavior |
| --- | --- | --- | --- | --- | --- |
| Default | `--button-primary-bg` (`--color-accent`) | `--button-primary-fg` (`--color-on-accent`) | `transparent` | FAB: `--shadow-fab`; inline: `none` | `pointer`, min `44 × 44 px` |
| Hover | `--color-accent-hover` | `--color-on-accent` | `transparent` | FAB: `--shadow-fab-hover` | `150 ms` color transition |
| Active | `--color-accent-active` | `--color-on-accent` | `transparent` | `--shadow-none` | Subtle `scale(0.98)` on FAB only |
| Focus-visible | Same as current state | Same as current state | Same as current state | `2 px` `--color-focus-ring` outline, `2 px` offset | Instant, never animated |
| Disabled | `--color-surface-subtle` | `--color-text-muted` | `--color-border` | `none` | `not-allowed`, `disabled` attr |
| Loading | `--color-accent` | Spinner icon + active label | `transparent` | `none` | `aria-busy="true"`, non-interactive |

#### Secondary / Outline Button (e.g., Household Switcher, Scan FAB Secondary)

| State | Background | Text / Icon | Border | Shadow |
| --- | --- | --- | --- | --- |
| Default | `--color-surface` | `--color-text-primary` | `1 px` `--color-border-strong` | FAB: `--shadow-fab`; inline: `none` |
| Hover | `--color-surface-subtle` | `--color-text-primary` | `1 px` `--color-border-strong` | Unchanged |
| Active | `--color-border` | `--color-text-primary` | `1 px` `--color-border-strong` | `none` |
| Focus-visible | Same as current state | Same as current state | `1 px` `--color-border-strong` | `2 px` `--color-focus-ring` outline, `2 px` offset |
| Disabled | `--color-surface-subtle` | `--color-text-muted` | `1 px` `--color-border` | `none` |
| Loading | `--color-surface` | Spinner + label | `1 px` `--color-border-strong` | `none` |

#### Navigation Item (5-Tab Bottom Bar & Desktop Sidebar)

| State | Background | Text / Icon | Indicator | Touch Target |
| --- | --- | --- | --- | --- |
| Default (inactive) | `transparent` | `--color-text-secondary` | None | `>= 44 × 44 px`, `>= 8 px` gap |
| Hover (inactive) | `--color-surface-subtle` | `--color-text-primary` | None | Unchanged |
| Active (pressed) | `--color-border` | `--color-text-primary` | None | Unchanged |
| Current route (`aria-current="page"`) | `--color-accent-soft` | `--color-accent-text` | Semibold text + soft pill + icon stroke | Unchanged |
| Focus-visible | Same as current state | Same as current state | `2 px` `--color-focus-ring` outline | Instant |

#### Surface & Async Feedback States (Shell & Screens)

| State | Presentation | Rule |
| --- | --- | --- |
| Loading | Neutral skeleton bars matching final layout height | Show only when no cached snapshot exists; never block cached reads. |
| Empty | Flat centered column on canvas (icon in soft disk, `h2`, concise body, primary CTA) | No nested cards; clear Vietnamese copy and single next action. |
| Error | Danger-soft bordered banner with `AlertOctagon` icon, problem statement, and retry button | Always provide a recovery action (`Thử lại`). |
| Offline / Pending sync | Top banner directly below header (`role="status"`, `aria-live="polite"`) | Online/idle: subtle surface + `Cloud` + count `"Đang chờ gửi (0)"`; offline: warning-soft + `CloudOff` + offline label + queued count. |
| Disabled / read-only (`viewer`) | Muted surface with explicit disabled semantics or hidden write CTAs | Never render clickable buttons that silently fail. |
| Overflow / truncation | `min-w-0`, `truncate` on single-line header/nav labels, `break-words` on display heads | Zero horizontal overflow from `320 px` to `1920 px`. |

### 3. Responsive Breakpoints

| Range | Layout | Navigation | Main Container | FAB Position |
| --- | --- | --- | --- | --- |
| `< 1024 px` (mobile/tablet portrait) | Header -> Sync Banner -> Main -> Bottom Nav | Sticky 5-column bottom bar with safe-area padding | Full width, `px-4`, capped `max-w-5xl` | Bottom-right above bottom nav |
| `>= 1024 px` (desktop) | Header spanning top; below: Left Sidebar (`240 px`) + Content column (Sync Banner -> Main) | Vertical list in sidebar (single `<nav>` landmark) | Centered `max-w-5xl`, `px-8` | Bottom-right inside viewport (`bottom-6 right-6`) |
