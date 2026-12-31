# 0046. Self-hosted typography and layout-matched loading skeletons

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

The Kho Nhà UI already declares Be Vietnam Pro and Inter in the design token stack, but neither font is bundled. This forces browsers to fall back to platform sans-serif fonts and leaves a 2027 design gap for Vietnamese text rendering and consistent typography. Several uncached full-screen loading states also use a centered spinner instead of representing the final layout.

## Decision

Self-host Be Vietnam Pro and Inter under `public/fonts/`, serve them with local `@font-face` declarations, and use `font-display: swap`. Keep Be Vietnam Pro as the primary family and Inter as an alternate family in the existing fallback stack.

Be Vietnam Pro ships as static files per weight (400, 500, 600, 700) and subset (Latin, Vietnamese). Inter ships as one variable file per subset. The service worker precaches the Be Vietnam Pro files so an offline session keeps the primary typeface; Inter is fetched on demand because it is only a fallback.

Use shared layout-matched skeleton components for uncached page and list loading states. Preserve spinner feedback only for submitting or retrying actions. Skeleton states must remain inside the existing layout and use `aria-busy="true"` with a polite loading status.

## Considered options

### Option A: Bundle local font assets and shared skeleton components (selected)
- **Pros:** No third-party font requests, weak-network resilience, predictable Vietnamese diacritic rendering, and layout stability during uncached loads.
- **Cons:** Adds committed font binaries and a small shared loading component set.

### Option B: Keep platform fallbacks and centered spinners
- **Pros:** No asset or component work.
- **Cons:** Fails the documented typography and loading-state design requirements.

## Consequences

- **Positive:** Stable self-hosted typography and faster perceived loading with layout-matched placeholders.
- **Negative:** Font binaries and license files must be maintained alongside the source.
- **Risks:** Variable-font coverage or malformed font declarations could affect glyph rendering; verify Vietnamese sample text and font fallback behavior in CI or manual device checks.

## Related

- Product specification: [Weak-network behavior](../PRODUCT_SPEC.md)
- Design principles: [ADR 0040](./0040-ui-skill-roles-and-design-principles.md)
- Offline snapshot: [ADR 0011](./0011-weak-network-strategy.md)
