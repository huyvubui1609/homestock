import { z } from 'zod';

export type InventoryStatusFilter =
  | 'all'
  | 'low_stock'
  | 'out_of_stock'
  | 'expiring_soon'
  | 'opened';

export interface InventoryStatusItem {
  quantity: number;
  min_quantity: number | null;
  track_expiry: boolean;
}

export interface InventoryLotStatus {
  quantity: number;
  opened_at: string | null;
  effective_expiry: string | null;
}

export function stripDiacritics(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function matchesInventorySearch(
  name: string,
  search: string,
  extraText: string[] = [],
): boolean {
  const normalizedSearch = stripDiacritics(search).trim();
  if (!normalizedSearch) return true;
  return [name, ...extraText].some((value) =>
    stripDiacritics(value).includes(normalizedSearch),
  );
}

export function isExpiringSoon(
  effectiveExpiry: string | null,
  now = new Date(),
  withinDays = 7,
): boolean {
  if (!effectiveExpiry) return false;
  const expiry = new Date(`${effectiveExpiry}T00:00:00`);
  if (Number.isNaN(expiry.getTime())) return false;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(today);
  end.setDate(end.getDate() + withinDays);
  return expiry >= today && expiry <= end;
}

export function isExpired(
  effectiveExpiry: string | null,
  now = new Date(),
): boolean {
  if (!effectiveExpiry) return false;
  const expiry = new Date(`${effectiveExpiry}T00:00:00`);
  if (Number.isNaN(expiry.getTime())) return false;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return expiry < today;
}

export function matchesInventoryStatusFilter(
  item: InventoryStatusItem,
  lots: InventoryLotStatus[],
  filter: InventoryStatusFilter,
  now = new Date(),
): boolean {
  if (filter === 'all') return true;
  if (filter === 'out_of_stock') return item.quantity === 0;
  if (filter === 'low_stock') {
    return (
      item.min_quantity !== null &&
      item.min_quantity !== undefined &&
      item.quantity <= item.min_quantity
    );
  }
  if (filter === 'expiring_soon') {
    return lots.some(
      (lot) =>
        lot.quantity > 0 &&
        isExpiringSoon(lot.effective_expiry, now),
    );
  }
  if (filter === 'opened') {
    return lots.some((lot) => lot.quantity > 0 && lot.opened_at !== null);
  }
  return true;
}

export type LotStatus = 'expired' | 'expiring_soon' | 'opened';

export function getLotStatuses(
  lot: InventoryLotStatus,
  now = new Date(),
): LotStatus[] {
  const statuses: LotStatus[] = [];
  if (lot.opened_at !== null) statuses.push('opened');
  if (isExpired(lot.effective_expiry, now)) statuses.push('expired');
  else if (isExpiringSoon(lot.effective_expiry, now)) {
    statuses.push('expiring_soon');
  }
  return statuses;
}

const uuidSchema = z.string().uuid();
const nullableUuidSchema = uuidSchema.nullable().optional();
const nullableStringSchema = z.string().nullable().optional();

export const itemFormSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    category_id: uuidSchema,
    location_id: nullableUuidSchema,
    person_ids: z.array(uuidSchema).default([]),
    brand: nullableStringSchema,
    size_value: z.number().positive().nullable().optional(),
    size_unit: nullableStringSchema,
    unit_label: z.string().trim().min(1).max(20),
    min_quantity: z.number().int().min(0).nullable().optional(),
    restock_to: z.number().int().min(0).nullable().optional(),
    track_expiry: z.boolean().default(false),
    pao_days: z.number().int().positive().nullable().optional(),
    barcode: z.string().trim().nullable().optional(),
    image_path: nullableStringSchema,
    note: z.string().trim().nullable().optional(),
    initial_quantity: z.number().int().min(0).nullable().optional(),
  })
  .refine(
    (value) =>
      value.min_quantity == null ||
      value.restock_to == null ||
      value.restock_to > value.min_quantity,
    { path: ['restock_to'] },
  );

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date')
  .nullable()
  .optional();

export const purchaseFormSchema = z.object({
  quantity: z.number().int().min(1),
  expiry_date: dateSchema,
  unit_price: z.number().int().min(0).nullable().optional(),
  store_id: nullableUuidSchema,
  brand: nullableStringSchema,
  size_value: z.number().positive().nullable().optional(),
  size_unit: nullableStringSchema,
  purchased_at: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)))
    .nullable()
    .optional(),
});

export const consumeFormSchema = z.object({
  quantity: z.number().int().min(1).default(1),
  reason: z.string().nullable().optional(),
});

export const openFormSchema = z.object({
  lot_id: nullableUuidSchema,
});

export const discardFormSchema = z.object({
  lot_id: uuidSchema,
  quantity: z.number().int().min(1),
  reason: z.string().nullable().optional(),
});

export const adjustFormSchema = z.object({
  new_quantity: z.number().int().min(0),
  reason: z.string().nullable().optional(),
});

export interface DeductionLot {
  opened_at: string | null;
  effective_expiry: string | null;
  purchased_at: string;
  [key: string]: unknown;
}

export function sortLotsForDeduction<T extends DeductionLot>(lots: T[]): T[] {
  return [...lots].sort((left, right) => {
    const leftOpened = left.opened_at !== null ? 0 : 1;
    const rightOpened = right.opened_at !== null ? 0 : 1;
    if (leftOpened !== rightOpened) return leftOpened - rightOpened;

    if (left.effective_expiry !== right.effective_expiry) {
      if (left.effective_expiry === null) return 1;
      if (right.effective_expiry === null) return -1;
      if (left.effective_expiry !== right.effective_expiry) {
        return left.effective_expiry.localeCompare(right.effective_expiry);
      }
    }

    const leftPurchased = Date.parse(left.purchased_at);
    const rightPurchased = Date.parse(right.purchased_at);
    return (
      (Number.isNaN(leftPurchased) ? Number.MAX_SAFE_INTEGER : leftPurchased) -
      (Number.isNaN(rightPurchased) ? Number.MAX_SAFE_INTEGER : rightPurchased)
    );
  });
}

export function calculateEffectiveExpiry(
  expiryDate: string | null,
  openedAt: Date | string | null,
  paoDays: number | null,
  timezone = 'UTC',
): string | null {
  if (!openedAt || paoDays == null || paoDays <= 0) return expiryDate;

  const opened = openedAt instanceof Date ? openedAt : new Date(openedAt);
  if (Number.isNaN(opened.getTime())) return expiryDate;

  let openedDate: string;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(opened);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const year = Number(values.year);
    const month = Number(values.month);
    const day = Number(values.day);
    if (!year || !month || !day) return expiryDate;
    const paoDate = new Date(Date.UTC(year, month - 1, day + paoDays));
    openedDate = [
      paoDate.getUTCFullYear(),
      String(paoDate.getUTCMonth() + 1).padStart(2, '0'),
      String(paoDate.getUTCDate()).padStart(2, '0'),
    ].join('-');
  } catch {
    return expiryDate;
  }

  if (!expiryDate) return openedDate;
  return expiryDate <= openedDate ? expiryDate : openedDate;
}
