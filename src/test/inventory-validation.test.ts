import { describe, expect, it } from 'vitest';
import {
  adjustFormSchema,
  calculateEffectiveExpiry,
  consumeFormSchema,
  discardFormSchema,
  itemFormSchema,
  openFormSchema,
  purchaseFormSchema,
  sortLotsForDeduction,
} from '@/lib/inventory-validation';

const uuid = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

describe('inventory validation', () => {
  it('trims item name and unit label and defaults person ids and expiry tracking', () => {
    const result = itemFormSchema.parse({
      name: '  Shampoo  ',
      category_id: uuid,
      unit_label: '  bottle  ',
    });
    expect(result.name).toBe('Shampoo');
    expect(result.unit_label).toBe('bottle');
    expect(result.person_ids).toEqual([]);
    expect(result.track_expiry).toBe(false);
  });

  it('rejects invalid item fields and enforces restock target', () => {
    expect(
      itemFormSchema.safeParse({
        name: ' ',
        category_id: 'invalid',
        unit_label: '',
      }).success,
    ).toBe(false);

    expect(
      itemFormSchema.safeParse({
        name: 'Milk',
        category_id: uuid,
        unit_label: 'box',
        min_quantity: 5,
        restock_to: 5,
      }).success,
    ).toBe(false);

    expect(
      itemFormSchema.safeParse({
        name: 'Milk',
        category_id: uuid,
        unit_label: 'box',
        min_quantity: 5,
        restock_to: 10,
        pao_days: 21,
      }).success,
    ).toBe(true);
  });

  it('validates purchase, consume, open, discard, and adjust forms', () => {
    expect(
      purchaseFormSchema.safeParse({
        quantity: 2,
        expiry_date: '2027-01-15',
        unit_price: 25000,
        store_id: uuid,
        purchased_at: '2026-12-30T10:00:00Z',
      }).success,
    ).toBe(true);
    expect(purchaseFormSchema.safeParse({ quantity: 0 }).success).toBe(false);
    expect(
      consumeFormSchema.parse({}).quantity,
    ).toBe(1);
    expect(openFormSchema.safeParse({ lot_id: null }).success).toBe(true);
    expect(
      discardFormSchema.safeParse({
        lot_id: uuid,
        quantity: 1,
        reason: 'expired',
      }).success,
    ).toBe(true);
    expect(
      discardFormSchema.safeParse({ lot_id: uuid, quantity: 0 }).success,
    ).toBe(false);
    expect(adjustFormSchema.safeParse({ new_quantity: 3 }).success).toBe(true);
    expect(adjustFormSchema.safeParse({ new_quantity: -1 }).success).toBe(false);
  });

  it('sorts lots by opened state, effective expiry, and purchase date', () => {
    const sorted = sortLotsForDeduction([
      {
        id: 'null-expiry',
        opened_at: '2026-12-30T10:00:00Z',
        effective_expiry: null,
        purchased_at: '2026-12-01T00:00:00Z',
      },
      {
        id: 'later-opened',
        opened_at: '2026-12-31T10:00:00Z',
        effective_expiry: '2027-02-01',
        purchased_at: '2026-11-01T00:00:00Z',
      },
      {
        id: 'earlier-expiry',
        opened_at: null,
        effective_expiry: '2027-01-01',
        purchased_at: '2026-12-01T00:00:00Z',
      },
      {
        id: 'earlier-purchased',
        opened_at: null,
        effective_expiry: '2027-01-01',
        purchased_at: '2026-10-01T00:00:00Z',
      },
    ]);

    expect(sorted.map((lot) => lot.id)).toEqual([
      'later-opened',
      'null-expiry',
      'earlier-purchased',
      'earlier-expiry',
    ]);
  });

  it('calculates effective expiry from the earlier printed or PAO date', () => {
    expect(
      calculateEffectiveExpiry(
        '2027-03-01',
        '2026-12-30T10:00:00Z',
        21,
        'UTC',
      ),
    ).toBe('2027-01-20');
    expect(
      calculateEffectiveExpiry('2027-01-10', '2026-12-30T10:00:00Z', 21, 'UTC'),
    ).toBe('2027-01-10');
    expect(calculateEffectiveExpiry(null, null, 21, 'UTC')).toBeNull();
  });
});
