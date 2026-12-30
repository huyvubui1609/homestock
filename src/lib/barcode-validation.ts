export interface BarcodeItem {
  id: string;
  barcode: string | null;
  archived_at: string | null;
}

export function findExistingBarcodeItem<T extends BarcodeItem>(
  items: T[],
  barcode: string,
): T | null {
  const normalized = barcode.trim();
  if (!normalized) return null;
  return (
    items.find(
      (item) =>
        item.archived_at === null && item.barcode?.trim() === normalized,
    ) ?? null
  );
}
