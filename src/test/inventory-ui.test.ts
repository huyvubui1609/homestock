import { describe, expect, it } from 'vitest';
import {
  getLotStatuses,
  matchesInventorySearch,
  matchesInventoryStatusFilter,
  stripDiacritics,
} from '@/lib/inventory-validation';

describe('inventory UI helpers', () => {
  it('matches Vietnamese text without diacritics', () => {
    expect(stripDiacritics('Dầu gội của Mẹ')).toBe('dau goi cua me');
    expect(matchesInventorySearch('Dầu gội của Mẹ', 'dau goi')).toBe(true);
    expect(matchesInventorySearch('Sữa bột', 'sua')).toBe(true);
  });

  it('filters low, out of stock, expiring, and opened items', () => {
    const item = { quantity: 1, min_quantity: 2, track_expiry: true };
    const activeLots = [
      {
        quantity: 1,
        opened_at: '2026-12-29T10:00:00Z',
        effective_expiry: '2027-01-03',
      },
    ];
    const now = new Date('2026-12-30T12:00:00Z');

    expect(
      matchesInventoryStatusFilter(item, activeLots, 'low_stock', now),
    ).toBe(true);
    expect(
      matchesInventoryStatusFilter(
        { ...item, quantity: 0 },
        activeLots,
        'out_of_stock',
        now,
      ),
    ).toBe(true);
    expect(
      matchesInventoryStatusFilter(item, activeLots, 'expiring_soon', now),
    ).toBe(true);
    expect(matchesInventoryStatusFilter(item, activeLots, 'opened', now)).toBe(
      true,
    );
  });

  it('formats lot status for expired, expiring soon, and opened lots', () => {
    const now = new Date('2026-12-30T12:00:00Z');
    expect(
      getLotStatuses(
        {
          quantity: 1,
          opened_at: '2026-12-29T10:00:00Z',
          effective_expiry: '2026-12-29',
        },
        now,
      ),
    ).toEqual(['opened', 'expired']);
    expect(
      getLotStatuses(
        {
          quantity: 1,
          opened_at: null,
          effective_expiry: '2027-01-03',
        },
        now,
      ),
    ).toEqual(['expiring_soon']);
  });
});
