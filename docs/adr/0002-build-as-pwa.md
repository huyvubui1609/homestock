# 0002. Build the app as a PWA instead of a native app

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Family members use a mix of Android, iOS, and desktop devices. The team does not have an Apple Developer account to distribute a native iOS app on the App Store.

## Decision

Build Kho Nhà as a Progressive Web App (PWA) that runs in Android, iOS, and desktop browsers and installs to the home screen from a single web codebase.

iOS limitations are accepted and handled in the UX flow:
- Web Push on iOS works only in a PWA installed to the Home Screen on iOS 16.4 or later, so request notification permission only after the install step.
- An installed iOS PWA uses storage isolated from Safari, so the sign-in flow prefers a 6-digit OTP code over a magic link (see ADR 0012).
- iOS has no automatic install prompt, so show clear visual instructions (Share → Add to Home Screen, UI: "Chia sẻ → Thêm vào MH chính").

## Considered options

### Option A: PWA (selected)
- **Pros:** one codebase for Android, iOS, and desktop; no Mac or Apple Developer fee required; instant updates without store review; simple static deployment.
- **Cons:** platform limits on iOS (push requires iOS 16.4+ and installation, storage is isolated from Safari, no Chrome-native barcode API).

### Option B: Native apps (Swift/Kotlin)
- **Pros:** full access to camera, push, background storage, and OS-native experience.
- **Cons:** requires two codebases, a Mac for iOS builds, and an Apple Developer account; beyond current resources.

### Option C: Cross-platform wrapper (Capacitor / React Native)
- **Pros:** reuses web/JS code and can still ship to the App Store and Play Store.
- **Cons:** still requires a Mac and an Apple Developer account to release on iOS; adds unnecessary build and release complexity for v1.0 scope.

## Consequences

- **Positive:** the static frontend deploys on a free CDN, onboarding is a single link, and there are no store listings to maintain.
- **Negative:** installing the app and enabling notifications on iOS takes more steps than a native app.
- **Risks:** iOS users who accidentally open the app in Safari instead of the Home Screen icon lose their session and queue and will not receive push notifications. Mitigation: show clear install instructions during onboarding and detect standalone mode before requesting push permission.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 1, 4)
- OTP and Google authentication: [0012-otp-and-google-auth.md](./0012-otp-and-google-auth.md)
- PWA packaging: [0015-pwa-inject-manifest.md](./0015-pwa-inject-manifest.md)
- Barcode scanning: [0016-barcode-scanning.md](./0016-barcode-scanning.md)
- Web Push notifications: [0019-daily-web-push-digest.md](./0019-daily-web-push-digest.md)
