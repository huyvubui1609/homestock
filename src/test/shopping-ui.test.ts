import { describe, expect, it } from 'vitest';
import {
  calculateShoppingTripTotal,
  groupShoppingItemsByCategory,
  sortShoppingItems,
} from '@/lib/shopping-validation';

describe('shopping UI helpers', () => {
  it('sorts shopping items by manual source then Vietnamese name', () => {
    const items = [
      {
        id: '1',
        name: 'Sữa',
        quantity: 1,
        source: 'auto',
        created_at: '2026-12-30T10:00:00Z',
      },
      {
        id: '2',
        name: 'Hành lá',
        quantity: 2,
        source: 'manual',
        created_at: '2026-12-30T10:00:00Z',
      },
      {
        id: '3',
        name: 'Giấy vệ sinh',
        quantity: 1,
        source: 'manual',
        created_at: '2026-12-29T10:00:00Z',
      },
    ] as const;

    expect(sortShoppingItems(items).map((item) => item.id)).toEqual([
      '3',
      '2',
      '1',
    ]);
  });

  it('groups shopping items by category and sorts group names', () => {
    const items = [
      {
        id: '1',
        name: 'Sữa',
        quantity: 1,
        source: 'manual',
        category_id: 'dairy',
        created_at: '2026-12-30T10:00:00Z',
      },
      {
        id: '2',
        name: 'Bột giặt',
        quantity: 1,
        source: 'auto',
        category_id: null,
        created_at: '2026-12-30T10:00:00Z',
      },
      {
        id: '3',
        name: 'Phô mai',
        quantity: 1,
        source: 'manual',
        category_id: 'dairy',
        created_at: '2026-12-30T10:00:00Z',
      },
    ] as const;

    const groups = groupShoppingItemsByCategory(
      items,
      [{ id: 'dairy', name: 'Sữa và sữa' }],
      'Chưa phân loại',
    );

    expect(groups.map((group) => group.label)).toEqual([
      'Chưa phân loại',
      'Sữa và sữa',
    ]);
    expect(groups[1]?.items.map((item) => item.id)).toEqual(['3', '1']);
  });

  it('calculates an estimated shopping trip total without treating missing prices as zero', () => {
    expect(
      calculateShoppingTripTotal([
        { quantity: 2, unitPrice: 12500 },
        { quantity: 1, unitPrice: null },
        { quantity: 3, unitPrice: 8000 },
      ]),
    ).toBe(49000);
  });
});
