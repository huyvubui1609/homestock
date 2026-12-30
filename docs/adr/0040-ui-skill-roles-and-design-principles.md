# 0040. Roles of the 5 UI skills and v1.0 design principles

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The project uses 5 UI skills (`impeccable`, `ui-ux-pro-max`, `hallmark`, `design-system`, `ui-styling`), which can overlap (for example, multiple skills editing `DESIGN.md` or setting conflicting rules). We need clear file ownership, an application order for new screens, and core design principles for v1.0.

## Decision

### 1. Roles of the 5 UI skills (use all five together for their strengths)

| Skill | Primary role |
|---|---|
| `impeccable` | Owns `PRODUCT.md` (`init`), screen scoping (`shape`), and review/refinement of existing UI (`critique`, `audit`, `harden`, `clarify`, `adapt`, `polish`, etc.). Generates `.impeccable/design.json` from `DESIGN.md`. |
| `ui-ux-pro-max` | UX rule library (accessibility, touch, forms, navigation, responsive) and stack guidance (`react`, `shadcn`, `html-tailwind`). In M0, run `--design-system` once as **reference input** (palette, fonts, style) saved to `docs/design/research/` to feed `hallmark`; it does not define official tokens. |
| `hallmark` | Sets initial design direction in M0 from `PRODUCT.md` and `docs/design/research/`; enforces its hard Floor and runs `sloplint --render` for each new screen. Never use it on an existing design unless explicitly named. |
| `design-system` | Three-layer token architecture (primitive -> semantic -> component) in `src/styles/tokens.css` mapped into Tailwind `@theme`, component state matrices, and the `validate-tokens` CI check. Skip slide generation. |
| `ui-styling` | Implements components with `shadcn/ui` (Radix) + Tailwind, mobile-first layouts, and ARIA wiring. |

### 2. `DESIGN.md` ownership and workflow order

- **Single `DESIGN.md`, split into 2 clearly owned sections:** the "Direction" section (direction, principles, Floor) is written by `hallmark`; the "Tokens and components" section is structured by `design-system` and updated by `impeccable document`. Each skill edits only its own section; no skill overwrites the entire file.
- **Stricter standard wins:** when two skills disagree, apply the stricter standard. Standards in `AGENTS.md` are the floor; skills may raise them, never lower them.
- **Order for a new screen:** `impeccable shape` -> `ui-ux-pro-max` (UX/stack rules) -> `hallmark` (direction; follow existing `DESIGN.md` once it exists) -> `design-system` (tokens, state matrices) -> `ui-styling` (implementation) -> `hallmark sloplint --render` + `impeccable critique/audit/harden/polish` -> `impeccable document` (update the tokens section of `DESIGN.md`).
- **`hallmark` CSS header stamp comment:** keep it in source; the minifier strips comments during build, so it does not leak into release bundles and does not conflict with `impeccable`.

### 3. Kho Nhà v1.0 design principles

- **Interface mode:** operational app (Operate), prioritizing fast one-handed actions.
- **Theme:** light theme only in v1.0; name tokens semantically so dark mode can be added later without changing components.
- **Item statuses:** always convey status using **color + icon + text** for all 6 states: expired (UI: "đã hết hạn"), expiring soon (UI: "sắp hết hạn"), open (UI: "đang mở"), low stock (UI: "sắp hết hàng"), out of stock (UI: "đã hết"), and pending sync (UI: "đang chờ gửi"). Specific colors are chosen by `hallmark` and must meet the contrast standards in `AGENTS.md`.
- **Typography:** a single sans font that supports Vietnamese diacritics and `tabular figures`, self-hosted (no Google Fonts CDN calls, so it works on weak networks and avoids leaking requests to third parties). Candidates: Be Vietnam Pro or Inter (`hallmark` selects in M0).
- **Layout:** compact inventory list rows (minimum 44 px height, large **−**/**+** buttons); card layout for item detail.
- **Navigation:** 5-tab bottom bar: **Needs attention** (UI: "Cần chú ý"), **Inventory** (UI: "Kho"), **Shopping** (UI: "Mua sắm"), **Stats** (UI: "Thống kê"), and **Household** (UI: "Nhà") (settings). Floating **Add / Scan** button (UI: "Thêm / Quét") on the Needs attention and Inventory tabs. Switches to a sidebar at 1024 px and above.
- **Icons:** use `lucide-react` (bundled with `shadcn/ui`); do not use emojis as icons.
- **Motion:** 150–250 ms for state transitions only; disabled when `prefers-reduced-motion` is enabled.
- **Interaction and feedback:** show cached data immediately; show skeletons only when no cache exists; show spinners only inside submitting buttons. Validate forms on blur and submit. Use confirmation dialogs for irreversible actions (delete household, delete account, remove member); stock actions use a 5-second **Undo** snackbar (UI: "Hoàn tác"). The **pending sync** bar (UI: "đang chờ gửi") sits at the top, right below the title bar.

## Considered options

### Option A: Use all 5 skills together with clear boundaries and strictest-wins rule (selected)
- **Pros:** leverages each skill's strengths, prevents `DESIGN.md` edit conflicts, and maintains one token system and design source of truth.
- **Cons:** multi-step process for new screens; requires discipline so no skill edits outside its owned section.

### Option B: Drop some skills and keep only 1–2 tools
- **Pros:** fewer rules to track.
- **Cons:** does not meet the user's goal of using all 5 skills together and drops unique benefits (`hallmark`'s `sloplint` gate, `design-system`'s 3-layer tokens + `validate-tokens`, `ui-ux-pro-max`'s UX/stack lookup).

## Consequences

- **Positive:** consistent v1.0 UI, solid accessibility, no external CDN font dependency, and clear boundaries between UI skills.
- **Negative:** requires maintaining `DESIGN.md` (2 sections), `src/styles/tokens.css`, and the `validate-tokens` CI script from M0.
- **Risks:** `ui-ux-pro-max`'s `--design-system` output could be mistaken for official tokens if not kept isolated under `docs/design/research/`.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 5, 8)
- Frontend stack: [0014-frontend-stack.md](./0014-frontend-stack.md)
- Weak-network strategy (pending-operations queue): [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
