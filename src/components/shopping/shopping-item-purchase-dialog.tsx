import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  ItemRow,
  StoreRow,
} from '@/hooks/use-household-snapshot';

export interface ShoppingPurchaseEntry {
  quantity: number;
  unitPrice: number | null;
  expiryDate: string | null;
  storeId: string | null;
  clientOpId: string;
  brand: string | null;
  sizeValue: number | null;
  sizeUnit: string | null;
}

export interface ShoppingItemPurchaseDialogProps {
  isOpen: boolean;
  item: ItemRow | null;
  shoppingQuantity: number;
  stores: readonly StoreRow[];
  initialStoreId: string | null;
  initialEntry?: ShoppingPurchaseEntry;
  onClose: () => void;
  onConfirm: (entry: ShoppingPurchaseEntry) => void;
}

export function ShoppingItemPurchaseDialog({
  isOpen,
  item,
  shoppingQuantity,
  stores,
  initialStoreId,
  initialEntry,
  onClose,
  onConfirm,
}: ShoppingItemPurchaseDialogProps) {
  const { t } = useTranslation();
  const [quantity, setQuantity] = useState(
    initialEntry?.quantity ?? shoppingQuantity,
  );
  const [unitPrice, setUnitPrice] = useState(
    initialEntry?.unitPrice?.toString() ?? '',
  );
  const [expiryDate, setExpiryDate] = useState(
    initialEntry?.expiryDate ?? '',
  );
  const [storeId, setStoreId] = useState(
    initialEntry?.storeId ?? initialStoreId,
  );

  useEffect(() => {
    if (!isOpen) return;
    setQuantity(initialEntry?.quantity ?? shoppingQuantity);
    setUnitPrice(initialEntry?.unitPrice?.toString() ?? '');
    setExpiryDate(initialEntry?.expiryDate ?? '');
    setStoreId(initialEntry?.storeId ?? initialStoreId);
  }, [
    initialEntry,
    initialStoreId,
    isOpen,
    shoppingQuantity,
  ]);

  if (!isOpen || !item) return null;

  const parsedPrice = unitPrice.trim() === '' ? null : Number(unitPrice);
  const isValidPrice =
    parsedPrice === null ||
    (Number.isInteger(parsedPrice) && parsedPrice >= 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shopping-purchase-title"
      className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center"
    >
      <button
        type="button"
        aria-label={t('common.dismiss')}
        className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="border-line bg-surface relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-y-auto rounded-t-card border p-5 sm:rounded-card">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="shopping-purchase-title"
            className="text-ink text-lg font-bold"
          >
            {t('shopping.purchase.title', { name: item.name })}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.dismiss')}
            className="text-ink-muted hover:bg-surface-subtle inline-flex size-11 items-center justify-center rounded-control"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid gap-4">
          <label className="grid gap-2 text-sm font-medium text-ink">
            {t('shopping.purchase.quantity')}
            <input
              type="number"
              min="1"
              step="1"
              value={quantity}
              onChange={(event) =>
                setQuantity(Math.max(1, Number(event.target.value) || 1))
              }
              className="border-line-strong bg-surface text-ink h-11 rounded-control border px-3 text-base"
            />
          </label>

          <label className="grid gap-2 text-sm font-medium text-ink">
            {t('shopping.purchase.unitPrice')}
            <input
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={unitPrice}
              onChange={(event) => setUnitPrice(event.target.value)}
              className="border-line-strong bg-surface text-ink h-11 rounded-control border px-3 text-base"
              aria-invalid={!isValidPrice}
            />
          </label>

          {item.track_expiry && (
            <label className="grid gap-2 text-sm font-medium text-ink">
              {t('shopping.purchase.expiryDate')}
              <input
                type="date"
                value={expiryDate}
                onChange={(event) => setExpiryDate(event.target.value)}
                className="border-line-strong bg-surface text-ink h-11 rounded-control border px-3 text-base"
              />
            </label>
          )}

          <label className="grid gap-2 text-sm font-medium text-ink">
            {t('shopping.purchase.store')}
            <select
              value={storeId ?? ''}
              onChange={(event) => setStoreId(event.target.value || null)}
              className="border-line-strong bg-surface text-ink h-11 rounded-control border px-3 text-base"
            >
              <option value="">
                {t('shopping.purchase.noStore')}
              </option>
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="border-line-strong text-ink hover:bg-surface-subtle inline-flex min-h-11 items-center justify-center rounded-control border px-4 text-sm font-semibold"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            disabled={!isValidPrice}
            onClick={() =>
              onConfirm({
                quantity,
                unitPrice: parsedPrice,
                expiryDate: expiryDate || null,
                storeId,
                clientOpId: initialEntry?.clientOpId ?? crypto.randomUUID(),
                brand: item.brand,
                sizeValue: item.size_value,
                sizeUnit: item.size_unit,
              })
            }
            className="bg-accent text-on-accent hover:bg-accent-hover inline-flex min-h-11 items-center justify-center rounded-control px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('shopping.purchase.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
