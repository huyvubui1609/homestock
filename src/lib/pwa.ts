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
