import { describe, expect, it } from 'vitest';
import {
  classifyNeedsAttention,
  emptyNeedsAttention,
} from '@/lib/needs-attention';

describe('needs attention helpers', () => {
  it('returns an empty result for missing RPC data', () => {
    expect(emptyNeedsAttention()).toEqual({
      expired: [],
      expiring_soon: [],
      opened_past_pao: [],
      low_stock: [],
      out_of_stock: [],
      summary: {
        expired: 0,
        expiring_soon: 0,
        opened_past_pao: 0,
        low_stock: 0,
        out_of_stock: 0,
      },
    });
    expect(classifyNeedsAttention(null)).toEqual(emptyNeedsAttention());
  });

  it('classifies and counts expired, expiring, low, and out-of-stock items', () => {
    const result = classifyNeedsAttention({
      expired: [
        {
          lot_id: 'lot-expired',
          item_id: 'item-expired',
          item_name: 'Expired milk',
          quantity: 1,
        },
      ],
      expiring_soon: [
        {
          lot_id: 'lot-soon',
          item_id: 'item-soon',
          item_name: 'Shampoo',
          quantity: 1,
        },
      ],
      opened_past_pao: [],
      low_stock: [
        {
          item_id: 'item-low',
          item_name: 'Rice',
          quantity: 1,
          min_quantity: 2,
        },
      ],
      out_of_stock: [
        {
          item_id: 'item-empty',
          item_name: 'Soap',
          quantity: 0,
          min_quantity: 1,
        },
      ],
    });

    expect(result.summary).toEqual({
      expired: 1,
      expiring_soon: 1,
      opened_past_pao: 0,
      low_stock: 1,
      out_of_stock: 1,
    });
  });
});
