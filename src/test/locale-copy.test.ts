import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import vi from '@/i18n/locales/vi.json';

const RETIRED_PHRASES = [
  'vui lòng',
  'nhập kho',
  'kiểm kê',
  'biến động kho',
  'đơn vị bao bì',
];

function collectCopy(node: unknown, path = ''): [string, string][] {
  if (typeof node === 'string') return [[path, node]];
  if (typeof node !== 'object' || node === null) return [];
  return Object.entries(node).flatMap(([key, value]) =>
    collectCopy(value, path ? `${path}.${key}` : key),
  );
}

describe('Vietnamese locale copy', () => {
  it('contains no retired warehouse term or filler phrase', () => {
    const copy = collectCopy(vi);
    expect(copy.length).toBeGreaterThan(0);

    const offendingKeys = copy
      .filter(([, text]) => {
        const normalized = text.normalize('NFC').toLowerCase();
        return RETIRED_PHRASES.some((phrase) =>
          normalized.includes(phrase.normalize('NFC')),
        );
      })
      .map(([key]) => key);

    expect(offendingKeys).toEqual([]);
  });

  it('uses household wording for the renamed stock terms', () => {
    expect(i18n.t('inventory.movements.purchase')).toBe('Thêm đồ');
    expect(i18n.t('inventory.detail.adjust')).toBe('Đếm lại');
    expect(i18n.t('inventory.detail.history')).toBe('Lịch sử đồ');
    expect(i18n.t('inventory.form.unitLabel')).toBe('Đóng gói / Hộp / Chai');
  });
});
