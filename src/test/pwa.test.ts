import { describe, expect, it, vi } from 'vitest';
import { isIosDevice, isStandalonePwa } from '@/lib/pwa';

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
});
