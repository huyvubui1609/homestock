# 0048. Native dialog element for modal views

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

Modal dialogs in previous iterations relied on custom React overlays with simulated backdrop and manual focus/Escape listeners. Custom overlays required complex `z-index` layering (`z-50` through `z-[90]`), struggled with nested modal focus traps, failed to make underlying page content inert to screen readers or keyboard navigation, and suffered from duplicate Escape handlers across consumer components.

## Decision

Migrate all application modal dialogs and bottom sheets to a shared `NativeDialog` component wrapping the browser's native `<dialog>` element and `HTMLDialogElement.prototype.showModal()`.

`NativeDialog` leverages the browser's top layer, built-in modal focus trapping, automatic backdrop rendering (`::backdrop`), native Escape dismissal, and native background inertness. Key behaviors include:
1. **Descendant event isolation:** `handleCancel` and `handleClose` verify `event.target === event.currentTarget` and ignore `cancel` or `close` events bubbling from descendant elements (such as `<input type="file">` file pickers or nested dialogs).
2. **Forced native close recovery:** When closed natively (e.g. Chromium second Escape) while the `open` prop is still `true` and `closeOnEscape` is `false`, `showModal()` is reinvoked to maintain synchronization with React state.
3. **Opt-out configuration:** Backdrop dismissal and Escape dismissal are configurable via `closeOnBackdrop` and `closeOnEscape` props.
4. **Bottom-sheet safe-area padding:** Bottom-sheet dialogs add `env(safe-area-inset-bottom)` to the bottom padding of their inner panel.

## Considered options

### Option A: Native `<dialog>` via shared `NativeDialog` wrapper (selected)
- **Pros:** Native top layer rendering, built-in accessibility focus trap, automatic inert background, eliminates `z-index` stacking wars, and standardizes modal lifecycles.
- **Cons:** Requires browser support for `<dialog>` (iOS Safari 15.4+).

### Option B: Third-party headless dialog library (Radix UI / Headless UI)
- **Pros:** Pre-built cross-browser abstraction.
- **Cons:** Adds third-party runtime dependencies and bundle weight contrary to the minimalist zero-bloat architecture.

### Option C: Retain custom `div` overlays with manual `z-index` stacking
- **Pros:** Backwards-compatible with older browser versions.
- **Cons:** Stacking defects, manual focus traps, inertness bugs, and persistent `z-index` complexity.

## Consequences

- **Positive:** Robust top-layer modal behavior, cleaner component code without manual `keydown` listeners, and complete background inertness.
- **Negative:** Modals require iOS Safari 15.4 or later; older browser versions cannot use native `showModal()`.
- **Risks:** `z-index` no longer orders modal dialogs because top-layer elements stack purely by open order. Elements rendered outside the dialog (such as the global undo snackbar) remain in the document body and are inert and non-interactive while a modal is open; this limitation is accepted.

## Related

- Product specification: [UI baseline and accessibility](../PRODUCT_SPEC.md)
- UI principles: [ADR 0040](./0040-ui-skill-roles-and-design-principles.md)
