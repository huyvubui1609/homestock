export interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function isStandalonePwa(
  navigatorValue: Navigator,
  matchMediaValue?: (query: string) => MediaQueryList,
): boolean {
  return (
    matchMediaValue?.('(display-mode: standalone)').matches === true ||
    ('standalone' in navigatorValue &&
      Boolean(
        (navigatorValue as Navigator & { standalone?: boolean }).standalone,
      ))
  );
}

export function isIosDevice(userAgent: string): boolean {
  return /iPad|iPhone|iPod/i.test(userAgent);
}

export function getGoogleOAuthRedirectUrl(origin: string): string {
  const url = new URL(origin);
  url.searchParams.set('oauth_callback', 'google');
  return url.toString();
}

export async function verifyIosPwaOAuthCallback(
  windowValue: Window,
): Promise<boolean> {
  const callbackUrl = new URL(windowValue.location.href);
  if (callbackUrl.searchParams.get('oauth_callback') !== 'google') {
    return false;
  }

  let persisted = false;
  if (typeof windowValue.navigator.storage?.persist === 'function') {
    persisted = await windowValue.navigator.storage.persist();
  }

  try {
    windowValue.localStorage.setItem(
      'homestock.oauth_callback_verified',
      String(Date.now()),
    );
  } catch {
    return false;
  }

  callbackUrl.searchParams.delete('oauth_callback');
  windowValue.history.replaceState(
    windowValue.history.state,
    '',
    `${callbackUrl.pathname}${callbackUrl.search}${callbackUrl.hash}`,
  );
  return persisted;
}
