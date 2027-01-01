# BrowserStack Real-Device Smoke Test Protocol & Results

- **Date:** 2026-12-30
- **Scope:** Kho Nhà (`homestock`) mobile app shell smoke verification on physical iOS and Android devices.
- **Test spec:** [tests/e2e/browserstack-smoke.spec.ts](../../tests/e2e/browserstack-smoke.spec.ts)
- **Execution status:** **Staged (not yet executed).** Both the Playwright smoke suite and this protocol are ready in the local repository and queued for execution once the GitHub repository remote and Cloudflare Pages preview URL (or `staging.homestock.app`) are established.

## Target Platforms

| Platform | Representative devices | Browser | OS target | Priority |
| --- | --- | --- | --- | --- |
| Apple iOS | iPhone 15, iPhone 14 | Mobile Safari (WebKit) | iOS 17+ (also spot-check latest iOS release) | Required |
| Android | Google Pixel 8, Samsung Galaxy S24 | Mobile Chrome (Chromium) | Android 14+ | Required |

## Required Environment Variables

Provide credentials strictly through CI secrets or an ephemeral runner shell. Never commit secrets to the repository.

| Variable | Purpose |
| --- | --- |
| `BROWSERSTACK_USERNAME` | BrowserStack account username for Automate / SDK authentication. |
| `BROWSERSTACK_ACCESS_KEY` | BrowserStack access key paired with the username. |
| `APP_URL` | Deployed Cloudflare Pages preview URL or staging URL (for example `https://staging.homestock.app`). Defaults to `http://localhost:5173` only when running manually outside CI. |

## BrowserStack Capabilities

Reference `bstack:options` capabilities for running the smoke suite against real mobile devices:

```json
{
  "projectName": "homestock",
  "buildName": "homestock-mobile-smoke",
  "sessionName": "app-shell-smoke",
  "realMobile": true,
  "local": false,
  "debug": true,
  "networkLogs": true,
  "consoleLogs": "errors",
  "devices": [
    {
      "deviceName": "iPhone 15",
      "osVersion": "17",
      "browserName": "safari"
    },
    {
      "deviceName": "Google Pixel 8",
      "osVersion": "14.0",
      "browserName": "chrome"
    },
    {
      "deviceName": "Samsung Galaxy S24",
      "osVersion": "14.0",
      "browserName": "chrome"
    }
  ]
}
```

> **Cloud-only execution (ADR 0043):** Do not install Playwright, BrowserStack SDK, or Node dependencies on the local workstation. Invoke the suite from GitHub Actions (or an approved cloud runner) with `APP_URL` pointing to a built preview deployment, because `vite dev` does not emit `<link rel="manifest">`.

Example runner command (once BrowserStack workflow/runner is configured):

```bash
APP_URL="https://<preview-branch>.homestock.pages.dev" \
  pnpm exec playwright test tests/e2e/browserstack-smoke.spec.ts
```

## Verification Checklist

### Automated checks (`browserstack-smoke.spec.ts`)

| # | Check | Pass criteria | iOS Safari (17+) | Android Chrome |
| --- | --- | --- | --- | --- |
| 1 | Document title | Loads with exact title `"Kho Nhà"`. | Pending | Pending |
| 2 | Manifest link & validity | Single `link[rel="manifest"]` returns HTTP 200 JSON with `name: "Kho Nhà"`, `short_name: "Kho Nhà"`, `display: "standalone"`, `start_url: "/"`, and at least 2 icons. | Pending | Pending |
| 3 | Sticky header | Sticky `<header>` stays at the top and shows heading `"Kho Nhà"` plus household switcher **Switch household** (UI: "Chuyển đổi nhà") with placeholder **My home** (UI: "Nhà của tôi"). | Pending | Pending |
| 4 | Status bar placement | Pending-sync banner (`role="status"`) renders directly below the sticky header without overlap. | Pending | Pending |
| 5 | 5-tab bottom navigation | Navigation landmark renders all 5 tabs: **Needs attention** (UI: "Cần chú ý"), **Inventory** (UI: "Kho"), **Shopping** (UI: "Mua sắm"), **Stats** (UI: "Thống kê"), **Household** (UI: "Nhà"). | Pending | Pending |
| 6 | Touch target dimensions | Every navigation tab bounding box measures `>= 44x44 CSS px`. | Pending | Pending |
| 7 | Route-scoped FABs | Action buttons **Add** (UI: "Thêm") and **Scan** (UI: "Quét") are visible on `/` and `/inventory`, and absent on `/shopping`, `/stats`, and `/household`. | Pending | Pending |
| 8 | Tab navigation & empty states | Clicking each tab updates the URL, sets `aria-current="page"`, and renders the corresponding clean empty state heading. | Pending | Pending |

### Manual real-device checks (BrowserStack Live)

| # | Check | Pass criteria | iOS Safari (17+) | Android Chrome |
| --- | --- | --- | --- | --- |
| 1 | WebKit font rendering with Vietnamese diacritics | Stacked marks (for example `ể`, `ữ`, `ậ`, `ồ`, `ắ`, `đ`) render crisply across headers, nav labels, status banner, and empty states with no vertical clipping or overlapping glyphs. | Pending | Pending |
| 2 | Manifest installability | Android Chrome offers "Install app" / "Add to Home screen" with the proper icon and `"Kho Nhà"` name. iOS Safari Share -> "Add to Home Screen" opens in standalone display mode without browser chrome. | Pending | Pending |
| 3 | Offline banner responsiveness | Toggling network throttling or Airplane Mode flips the status banner from `"Đang chờ gửi (0)"` (pending sync) to `"Đang ngoại tuyến, chờ gửi (0)"` (offline, pending sync) with clear amber warning contrast plus `CloudOff` icon. | Pending | Pending |
| 4 | Safe-area & thumb ergonomics | Bottom navigation clears the iOS home indicator (`env(safe-area-inset-bottom)`); FABs do not overlap bottom tabs or empty-state CTAs; no horizontal overflow occurs. | Pending | Pending |
| 5 | Minimum text size & focus ring | Mobile body copy renders at `>= 16px` (prevents iOS auto-zoom once inputs are added). Contrast meets WCAG 2.2 AA (`>= 4.5:1` normal text). | Pending | Pending |

## Known Caveats Before First Run

- **Self-hosted font asset:** `Be Vietnam Pro` and `Inter` `.woff2` files are bundled under `public/fonts/` ([ADR 0046](../adr/0046-self-hosted-typography-and-layout-skeletons.md)); verify Vietnamese diacritic alignment with the bundled font on a real device.
- **Offline toggle automation:** Because Playwright offline emulation behaves inconsistently on real iOS Safari sessions in BrowserStack, offline banner switching is tracked under the manual BrowserStack Live checklist above rather than inside the automated spec.
- **CI default behavior:** In the default GitHub Actions `e2e-tests` job (`CI=true` without `APP_URL`), `browserstack-smoke.spec.ts` skips automatically so it does not fail against the local `vite dev` server on port `4173`. Always set `APP_URL` explicitly in BrowserStack runs.
- **Current blocker:** BrowserStack credentials and a deployed preview URL are not configured for the repository, so CI runs no real-device job and real-device verification is not claimed. Configure `BROWSERSTACK_USERNAME`, `BROWSERSTACK_ACCESS_KEY`, and `APP_URL` through repository secrets/variables, then add the real-device runner before marking iOS/Android checks complete.

## Results Log

Record executed runs below once the remote repository and preview environment exist.

| Run date | Preview URL / SHA | Device & OS | Automated result | Manual notes |
| --- | --- | --- | --- | --- |
| Pending | Pending GitHub remote + Cloudflare Pages preview | iPhone 15 (iOS 17+, Safari) | Not run | Staged |
| Pending | Pending GitHub remote + Cloudflare Pages preview | Google Pixel 8 (Android 14+, Chrome) | Not run | Staged |
| Pending | Pending GitHub remote + Cloudflare Pages preview | Samsung Galaxy S24 (Android 14+, Chrome) | Not run | Staged |
