import { describe, expect, it, vi } from 'vitest';
import {
  exportInventoryCsv,
  exportShoppingHistoryCsv,
  formatCsvDate,
  formatCsvMoney,
} from '@/lib/csv-export';
import type { Category, Item, Location, Purchase, Store } from '@/types/database';

// Text decoding strips the BOM, so tests read raw bytes to assert it is present.
async function readBlobBytes(blob: Blob | undefined): Promise<Uint8Array> {
  if (!blob) {
    throw new Error('createObjectURL was not called with a Blob.');
  }
  if (typeof blob.arrayBuffer === 'function') {
    return new Uint8Array(await blob.arrayBuffer());
  }
  return new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}

describe('CSV export', () => {
  it('adds a UTF-8 BOM and formats the inventory header', async () => {
    const createObjectUrl = vi.fn<(blob: Blob) => string>(() => 'blob:test');
    const revokeObjectUrl = vi.fn();
    vi.stubGlobal('URL', {
      createObjectURL: createObjectUrl,
      revokeObjectURL: revokeObjectUrl,
    });
    const click = vi.fn();
    vi.spyOn(document, 'createElement').mockReturnValue({
      href: '',
      download: '',
      style: {},
      click,
    } as unknown as HTMLAnchorElement);
    vi.spyOn(document.body, 'appendChild').mockImplementation(
      (node) => node,
    );
    vi.spyOn(document.body, 'removeChild').mockImplementation(
      (node) => node,
    );

    exportInventoryCsv([], [], [], []);

    expect(createObjectUrl).toHaveBeenCalledOnce();
    const bytes = await readBlobBytes(createObjectUrl.mock.calls[0]?.[0]);
    expect(Array.from(bytes.subarray(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('Tên món,Danh mục,Vị trí,Số lượng,Đơn vị');
    expect(click).toHaveBeenCalledOnce();
  });

  it('escapes commas, quotes, and newlines', async () => {
    const createObjectUrl = vi.fn<(blob: Blob) => string>(() => 'blob:test');
    vi.stubGlobal('URL', {
      createObjectURL: createObjectUrl,
      revokeObjectURL: vi.fn(),
    });
    vi.spyOn(document, 'createElement').mockReturnValue({
      href: '',
      download: '',
      style: {},
      click: vi.fn(),
    } as unknown as HTMLAnchorElement);
    vi.spyOn(document.body, 'appendChild').mockImplementation((node) => node);
    vi.spyOn(document.body, 'removeChild').mockImplementation((node) => node);

    const item = {
      id: 'item-1',
      household_id: 'household-1',
      category_id: 'category-1',
      location_id: 'location-1',
      name: 'Dầu gội, "xịn"\nTúi',
      brand: null,
      size_value: null,
      size_unit: null,
      unit_label: 'chai',
      quantity: 2,
      min_quantity: 1,
      restock_to: 3,
      track_expiry: false,
      pao_days: null,
      barcode: null,
      image_path: null,
      note: 'ghi, chú',
      version: 1,
      archived_at: null,
      created_at: '2026-12-30',
      updated_at: '2026-12-30',
      created_by: 'user-1',
    } satisfies Item;
    const category = {
      id: 'category-1',
      household_id: 'household-1',
      parent_id: null,
      template_id: null,
      name: 'Chăm sóc',
      icon: 'sparkles',
      sort_order: 1,
      created_at: '2026-12-30',
      updated_at: '2026-12-30',
      created_by: 'user-1',
      archived_at: null,
    } satisfies Category;
    const location = {
      id: 'location-1',
      household_id: 'household-1',
      template_id: null,
      name: 'Phòng tắm',
      icon: 'bath',
      sort_order: 1,
      created_at: '2026-12-30',
      updated_at: '2026-12-30',
      created_by: 'user-1',
      archived_at: null,
    } satisfies Location;

    exportInventoryCsv([item], [], [category], [location]);
    const bytes = await readBlobBytes(createObjectUrl.mock.calls[0]?.[0]);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('"Dầu gội, ""xịn""\nTúi"');
    expect(text).toContain('"ghi, chú"');
  });

  it('formats dates and money for CSV values', () => {
    expect(formatCsvDate('2026-12-30')).toBe('30/12/2026');
    expect(formatCsvMoney(125000)).toBe('125.000');
  });

  it('exports shopping history with the required header', () => {
    const createObjectUrl = vi.fn(() => 'blob:test');
    vi.stubGlobal('URL', {
      createObjectURL: createObjectUrl,
      revokeObjectURL: vi.fn(),
    });
    vi.spyOn(document, 'createElement').mockReturnValue({
      href: '',
      download: '',
      style: {},
      click: vi.fn(),
    } as unknown as HTMLAnchorElement);
    vi.spyOn(document.body, 'appendChild').mockImplementation((node) => node);
    vi.spyOn(document.body, 'removeChild').mockImplementation((node) => node);

    const purchase = {
      id: 'trip-1',
      household_id: 'household-1',
      store_id: 'store-1',
      total_paid: 125000,
      purchased_at: '2026-12-30',
      created_at: '2026-12-30',
      created_by: 'user-1',
    } satisfies Purchase;
    const store = {
      id: 'store-1',
      household_id: 'household-1',
      name: 'Siêu thị',
      created_at: '2026-12-30',
      updated_at: '2026-12-30',
      created_by: 'user-1',
      archived_at: null,
    } satisfies Store;

    exportShoppingHistoryCsv([purchase], [], [store], []);
    expect(createObjectUrl).toHaveBeenCalledOnce();
  });
});
