import { describe, expect, it } from 'vitest';
import {
  addShoppingItemSchema,
  completeShoppingTripSchema,
} from '@/lib/shopping-validation';

const itemId = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const purchaseId = 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12';
const shoppingItemId = 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13';
const clientOpId = 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14';

describe('shopping validation', () => {
  it('requires either item_id or text for an add shopping item', () => {
    expect(addShoppingItemSchema.safeParse({}).success).toBe(false);
    expect(
      addShoppingItemSchema.safeParse({ item_id: itemId }).success,
    ).toBe(true);
    expect(
      addShoppingItemSchema.safeParse({ text: '  Milk  ' }).success,
    ).toBe(true);
    expect(
      addShoppingItemSchema.safeParse({ item_id: null, text: '  ' }).success,
    ).toBe(false);
  });

  it('validates shopping trip items and non-negative amounts', () => {
    expect(
      completeShoppingTripSchema.safeParse({
        purchase_id: purchaseId,
        store_id: null,
        total_paid: 25000,
        purchased_at: '2026-12-30T10:00:00Z',
        items: [
          {
            shopping_item_id: shoppingItemId,
            item_id: itemId,
            quantity: 2,
            unit_price: 12500,
            expiry_date: '2027-01-15',
            brand: 'Brand',
            size_value: 500,
            size_unit: 'ml',
            client_op_id: clientOpId,
          },
        ],
      }).success,
    ).toBe(true);
    expect(
      completeShoppingTripSchema.safeParse({
        purchase_id: purchaseId,
        total_paid: -1,
        items: [],
      }).success,
    ).toBe(false);
    expect(
      completeShoppingTripSchema.safeParse({
        purchase_id: purchaseId,
        items: [
          {
            item_id: itemId,
            quantity: 0,
            client_op_id: clientOpId,
          },
        ],
      }).success,
    ).toBe(false);
  });
});
