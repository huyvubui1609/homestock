# 0016. Barcode scanning with the `barcode-detector` polyfill

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Adding and purchasing items need fast camera barcode scanning: if a barcode already exists in the household, open that item to add stock. Android Chrome natively supports the `BarcodeDetector` API, but iOS Safari/WebKit does not.

## Decision

Use the `barcode-detector` polyfill:
- On browsers with native `BarcodeDetector` (Android Chrome): use the system API without downloading extra WASM.
- On browsers without native support (iOS Safari/PWA): fall back to ZXing WebAssembly.

Ensure the CSP in `_headers` allows WebAssembly if the browser requires it when loading ZXing WASM, and test the camera flow on real iPhone/Android devices in milestone M5.

## Considered options

### Option A: `barcode-detector` polyfill (selected)
- **Pros:** follows the standard `BarcodeDetector` Web API; near-zero bundle overhead on Android; works on iOS via ZXing WASM.
- **Cons:** the first scan on iOS must download the `.wasm` file (account for caching, weak networks, and CSP).

### Option B: Pure-JS scanner on all browsers (ignoring the native API)
- **Pros:** identical behavior across every device.
- **Cons:** higher CPU/battery usage and skips hardware acceleration available on Android Chrome.

### Option C: Skip barcode scanning on iOS
- **Pros:** simpler, no WASM needed.
- **Cons:** breaks a core workflow for family members using iPhones.

## Consequences

- **Positive:** one API in application code that works on both Android and iOS.
- **Negative:** ZXing WASM assets must be served from the same origin (or allowed by CSP), and missing camera permissions / weak networks must be handled.
- **Risks:** an overly strict CSP can block `.wasm` execution (for example, missing `'wasm-unsafe-eval'` if the runtime requires it), or the file may fail to load on the first offline scan. Mitigation: verify CSP and test on a real iPhone in M2/M5.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 5, 8)
- Hosting and CSP `_headers`: [0020-cloudflare-pages-hosting.md](./0020-cloudflare-pages-hosting.md)
