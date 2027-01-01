import { describe, expect, it, vi } from 'vitest';
import {
  clearInstallPrompt,
  getInstallPrompt,
  isIosDevice,
  isStandalonePwa,
  subscribeInstallPrompt,
  type InstallPromptEvent,
} from '@/lib/pwa';

describe('PWA detection', () => {
  it('detects iOS devices', () => {
    expect(
      isIosDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'),
    ).toBe(true);
    expect(isIosDevice('Mozilla/5.0 (Linux; Android 14)')).toBe(false);
  });

  it('detects standalone display mode', () => {
    const navigatorValue = {} as Navigator;
    const matchMediaValue = vi.fn(() => ({ matches: true }) as MediaQueryList);

    expect(isStandalonePwa(navigatorValue, matchMediaValue)).toBe(true);
  });

  it('detects the iOS standalone flag and reports a browser tab as not installed', () => {
    const matchMediaValue = vi.fn(() => ({ matches: false }) as MediaQueryList);

    expect(
      isStandalonePwa(
        { standalone: true } as unknown as Navigator,
        matchMediaValue,
      ),
    ).toBe(true);
    expect(isStandalonePwa({} as Navigator, matchMediaValue)).toBe(false);
  });

  it('captures beforeinstallprompt event and notifies subscribers', () => {
    clearInstallPrompt();
    const subscriber = vi.fn();
    const unsubscribe = subscribeInstallPrompt(subscriber);

    const mockEvent = new Event('beforeinstallprompt', {
      cancelable: true,
    }) as InstallPromptEvent;
    mockEvent.prompt = vi.fn().mockResolvedValue(undefined);
    mockEvent.userChoice = Promise.resolve({
      outcome: 'accepted',
      platform: 'web',
    });

    window.dispatchEvent(mockEvent);

    expect(mockEvent.defaultPrevented).toBe(true);
    expect(getInstallPrompt()).toBe(mockEvent);
    expect(subscriber).toHaveBeenCalledTimes(1);

    clearInstallPrompt();
    expect(getInstallPrompt()).toBeNull();
    expect(subscriber).toHaveBeenCalledTimes(2);

    unsubscribe();
  });
});
