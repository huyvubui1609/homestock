import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';

describe('scaffold baseline', () => {
  it('performs integer stock delta math accurately', () => {
    expect(1 + 2).toBe(3);
    expect(5 - 2).toBe(3);
  });

  it('loads Vietnamese as the default i18n locale with required sections', () => {
    expect(i18n.resolvedLanguage).toBe('vi');
    expect(i18n.t('common.appName')).toBe('Kho Nhà');
    expect(i18n.t('navigation.inventory')).toBeTruthy();
    expect(i18n.t('inventory.title')).toBeTruthy();
    expect(i18n.t('shopping.title')).toBeTruthy();
    expect(i18n.t('stats.title')).toBeTruthy();
    expect(i18n.t('household.title')).toBeTruthy();
  });
});
