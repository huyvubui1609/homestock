export interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredInstallPrompt: InstallPromptEvent | null = null;
const installPromptSubscribers = new Set<() => void>();

function notifySubscribers(): void {
  installPromptSubscribers.forEach((subscriber) => subscriber());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event as InstallPromptEvent;
    notifySubscribers();
  });
}

export function getInstallPrompt(): InstallPromptEvent | null {
  return deferredInstallPrompt;
}

export function subscribeInstallPrompt(listener: () => void): () => void {
  installPromptSubscribers.add(listener);
  return () => {
    installPromptSubscribers.delete(listener);
  };
}

export function clearInstallPrompt(): void {
  deferredInstallPrompt = null;
  notifySubscribers();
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
