import { z } from 'zod';

const uuidSchema = z.string().uuid();
const nullableUuidSchema = uuidSchema.nullable().optional();

export const addShoppingItemSchema = z
  .object({
    item_id: nullableUuidSchema,
    text: z.string().trim().min(1).max(100).nullable().optional(),
    quantity: z.number().int().min(1).default(1),
  })
  .refine(
    (value) =>
      value.item_id != null ||
      (typeof value.text === 'string' && value.text.trim().length > 0),
    { path: ['item_id'] },
  );

export const updateShoppingItemSchema = z.object({
  quantity: z.number().int().min(1),
  text: z.string().trim().nullable().optional(),
});

export const shoppingTripItemSchema = z.object({
  shopping_item_id: nullableUuidSchema,
  item_id: uuidSchema,
  quantity: z.number().int().min(1),
  unit_price: z.number().int().min(0).nullable().optional(),
  expiry_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  brand: z.string().nullable().optional(),
  size_value: z.number().positive().nullable().optional(),
  size_unit: z.string().nullable().optional(),
  client_op_id: uuidSchema,
});

export const completeShoppingTripSchema = z.object({
  purchase_id: uuidSchema,
  store_id: nullableUuidSchema,
  total_paid: z.number().int().min(0).nullable().optional(),
  purchased_at: z.string().nullable().optional(),
  items: z.array(shoppingTripItemSchema),
});

export type AddShoppingItemInput = z.infer<typeof addShoppingItemSchema>;
export type UpdateShoppingItemInput = z.infer<
  typeof updateShoppingItemSchema
>;
export type ShoppingTripItemInput = z.infer<typeof shoppingTripItemSchema>;
export type CompleteShoppingTripInput = z.infer<
  typeof completeShoppingTripSchema
>;
