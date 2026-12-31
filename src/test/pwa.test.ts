import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getGoogleOAuthRedirectUrl,
  isIosDevice,
  isStandalonePwa,
} from '@/lib/pwa';

afterEach(() => {
  vi.restoreAllMocks();
});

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

  it('adds an explicit Google OAuth callback marker', () => {
    expect(
      getGoogleOAuthRedirectUrl('https://staging.homestock.app'),
    ).toBe('https://staging.homestock.app/?oauth_callback=google');
  });
});
