import { describe, expect, it } from 'vitest';
import {
  BARCODE_FORMATS,
  isBarcodeFormat,
} from '@/lib/barcode-scanner';
import { findExistingBarcodeItem } from '@/lib/barcode-validation';

describe('barcode helpers', () => {
  it('validates the supported barcode formats', () => {
    expect(BARCODE_FORMATS).toEqual([
      'ean_13',
      'ean_8',
      'upc_a',
      'upc_e',
      'code_128',
      'qr_code',
    ]);
    expect(isBarcodeFormat('ean_13')).toBe(true);
    expect(isBarcodeFormat('aztec')).toBe(false);
  });

  it('looks up only active household items with an exact barcode', () => {
    const items = [
      { id: 'one', barcode: '123456', archived_at: null },
      { id: 'two', barcode: '789012', archived_at: '2026-12-30' },
    ];
    expect(findExistingBarcodeItem(items, ' 123456 ')?.id).toBe('one');
    expect(findExistingBarcodeItem(items, '789012')).toBeNull();
    expect(findExistingBarcodeItem(items, '')).toBeNull();
  });
});
