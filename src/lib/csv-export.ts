import type {
  Category,
  Item,
  Location,
  Purchase,
  StockLot,
  Store,
} from '@/types/database';

export interface CsvShoppingPurchase {
  id?: string;
  trip_id?: string;
  purchase_id?: string | null;
  item_id?: string | null;
  store_id?: string | null;
  quantity?: number | null;
  unit_price?: number | null;
  total_paid?: number | null;
  purchased_at?: string | null;
  purchasedAt?: string | null;
  note?: string | null;
  name?: string | null;
}

export interface CsvShoppingTrip {
  id?: string;
  store_id?: string | null;
  purchased_at?: string | null;
  purchasedAt?: string | null;
  total_paid?: number | null;
  note?: string | null;
  items?: CsvShoppingPurchase[];
  purchases?: CsvShoppingPurchase[];
}

export function formatCsvDate(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${date.getFullYear()}`;
}

export function formatCsvMoney(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '';
  return new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: 0,
  }).format(value);
}

function escapeCsvField(value: unknown): string {
  const text = value == null ? '' : String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function toCsv(rows: string[][]): string {
  return `\uFEFF${rows.map((row) => row.map(escapeCsvField).join(',')).join('\r\n')}`;
}

function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportInventoryCsv(
  items: Item[],
  lots: StockLot[],
  categories: Category[],
  locations: Location[],
): void {
  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );
  const locationNames = new Map(
    locations.map((location) => [location.id, location.name]),
  );
  const lotsByItem = new Map<string, StockLot[]>();
  for (const lot of lots) {
    const itemLots = lotsByItem.get(lot.item_id) ?? [];
    itemLots.push(lot);
    lotsByItem.set(lot.item_id, itemLots);
  }

  const rows: string[][] = [
    [
      'Tên món',
      'Danh mục',
      'Vị trí',
      'Số lượng',
      'Đơn vị',
      'Số lượng tối thiểu',
      'Mức bổ sung',
      'Số lô',
      'Hạn dùng gần nhất',
      'Ghi chú',
    ],
  ];

  for (const item of items) {
    const itemLots = lotsByItem.get(item.id) ?? [];
    const activeExpiryDates = itemLots
      .filter((lot) => lot.quantity > 0)
      .map((lot) => lot.effective_expiry ?? lot.expiry_date)
      .filter((value): value is string => Boolean(value));
    const nearestExpiry = activeExpiryDates.sort()[0] ?? '';

    rows.push([
      item.name,
      categoryNames.get(item.category_id) ?? '',
      item.location_id ? (locationNames.get(item.location_id) ?? '') : '',
      String(item.quantity),
      item.unit_label,
      item.min_quantity == null ? '' : String(item.min_quantity),
      item.restock_to == null ? '' : String(item.restock_to),
      String(itemLots.filter((lot) => lot.quantity > 0).length),
      nearestExpiry ? formatCsvDate(nearestExpiry) : '',
      item.note ?? '',
    ]);
  }

  downloadCsv('homestock-inventory.csv', toCsv(rows));
}

export function exportShoppingHistoryCsv(
  shoppingTrips: Array<Purchase | CsvShoppingTrip>,
  purchases: Array<CsvShoppingPurchase>,
  stores: Store[],
  items: Item[],
): void {
  const storeNames = new Map(stores.map((store) => [store.id, store.name]));
  const itemNames = new Map(items.map((item) => [item.id, item.name]));
  const itemUnits = new Map(items.map((item) => [item.id, item.unit_label]));
  const rows: string[][] = [
    [
      'Ngày mua',
      'Cửa hàng',
      'Tên món',
      'Số lượng',
      'Đơn vị',
      'Đơn giá (VND)',
      'Tổng tiền (VND)',
      'Ghi chú',
    ],
  ];

  const tripLineItems = new Map<string, CsvShoppingPurchase[]>();
  for (const purchase of purchases) {
    const tripId =
      purchase.trip_id ??
      purchase.purchase_id ??
      (purchase as unknown as { shopping_trip_id?: string }).shopping_trip_id ??
      '';
    if (tripId) {
      const lineItems = tripLineItems.get(tripId) ?? [];
      lineItems.push(purchase);
      tripLineItems.set(tripId, lineItems);
    }
  }

  for (const trip of shoppingTrips) {
    const tripRecord = trip as CsvShoppingTrip;
    const tripId = tripRecord.id ?? '';
    const nestedItems = tripRecord.items ?? tripRecord.purchases;
    const lineItems =
      nestedItems ??
      tripLineItems.get(tripId) ??
      (purchases.length === 1 ? purchases : []);
    const date = tripRecord.purchased_at ?? tripRecord.purchasedAt ?? '';
    const storeName = tripRecord.store_id
      ? (storeNames.get(tripRecord.store_id) ?? '')
      : '';
    const totalPaid =
      tripRecord.total_paid == null ? null : tripRecord.total_paid;

    if (lineItems.length === 0) {
      rows.push([
        formatCsvDate(date),
        storeName,
        '',
        '',
        '',
        '',
        totalPaid == null ? '' : formatCsvMoney(totalPaid),
        tripRecord.note ?? '',
      ]);
      continue;
    }

    for (const line of lineItems) {
      const itemId = line.item_id ?? null;
      const quantity = line.quantity == null ? '' : String(line.quantity);
      const unitPrice = line.unit_price == null ? null : line.unit_price;
      const lineTotal =
        unitPrice != null && line.quantity != null
          ? unitPrice * line.quantity
          : line.total_paid == null
            ? null
            : line.total_paid;
      rows.push([
        formatCsvDate(date || line.purchased_at || line.purchasedAt),
        storeName ||
          (line.store_id ? (storeNames.get(line.store_id) ?? '') : ''),
        line.name ?? (itemId ? (itemNames.get(itemId) ?? '') : ''),
        quantity,
        itemId ? (itemUnits.get(itemId) ?? '') : '',
        unitPrice == null ? '' : formatCsvMoney(unitPrice),
        lineTotal == null ? '' : formatCsvMoney(lineTotal),
        line.note ?? tripRecord.note ?? '',
      ]);
    }
  }

  downloadCsv('homestock-shopping-history.csv', toCsv(rows));
}
