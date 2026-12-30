import { useEffect, useMemo, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  ItemRow,
  StoreRow,
} from '@/hooks/use-household-snapshot';
import type { ShoppingListItem } from '@/hooks/use-shopping-list';
import {
  useCheckOffShoppingItem,
  useCompleteShoppingTrip,
} from '@/hooks/use-shopping-mutations';
import {
  calculateShoppingTripTotal,
  sortShoppingItems,
} from '@/lib/shopping-validation';
import {
  ShoppingItemPurchaseDialog,
  type ShoppingPurchaseEntry,
} from '@/components/shopping/shopping-item-purchase-dialog';

interface ShoppingModeProgress {
  checkedIds: string[];
  entries: Record<string, ShoppingPurchaseEntry>;
  purchaseId: string;
}

export interface ShoppingModeViewProps {
  householdId: string;
  items: readonly ShoppingListItem[];
  inventoryItems: readonly ItemRow[];
  stores: readonly StoreRow[];
  onClose: () => void;
}

export function ShoppingModeView({
  householdId,
  items,
  inventoryItems,
  stores,
  onClose,
}: ShoppingModeViewProps) {
  const { t } = useTranslation();
  const completeTripMutation = useCompleteShoppingTrip(householdId);
  const checkOffMutation = useCheckOffShoppingItem(householdId);
  const storageKey = `homestock-shopping-mode-${householdId}`;
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [purchaseId, setPurchaseId] = useState<string>(() => crypto.randomUUID());
  const [entries, setEntries] = useState<
    Record<string, ShoppingPurchaseEntry>
  >({});
  const [purchaseItem, setPurchaseItem] =
    useState<ShoppingListItem | null>(null);
  const [isFinishOpen, setIsFinishOpen] = useState(false);
  const [totalPaid, setTotalPaid] = useState('');
  const [isCompleting, setIsCompleting] = useState(false);
  const [hasLoadedProgress, setHasLoadedProgress] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (!saved) return;
      const progress = JSON.parse(saved) as ShoppingModeProgress;
      setCheckedIds(Array.isArray(progress.checkedIds) ? progress.checkedIds : []);
      setEntries(progress.entries ?? {});
      if (typeof progress.purchaseId === 'string') {
        setPurchaseId(progress.purchaseId);
      }
      setHasLoadedProgress(true);
    } catch {
      sessionStorage.removeItem(storageKey);
      setHasLoadedProgress(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!hasLoadedProgress) return;
    const progress: ShoppingModeProgress = {
      checkedIds,
      entries,
      purchaseId,
    };
    sessionStorage.setItem(storageKey, JSON.stringify(progress));
  }, [checkedIds, entries, hasLoadedProgress, purchaseId, storageKey]);

  const sortedItems = useMemo(() => sortShoppingItems(items), [items]);
  const selectedEntries = checkedIds
    .map((id) => entries[id])
    .filter((entry): entry is ShoppingPurchaseEntry => Boolean(entry));
  const estimatedTotal = calculateShoppingTripTotal(
    selectedEntries.map((entry) => ({
      quantity: entry.quantity,
      unitPrice: entry.unitPrice,
    })),
  );
  const purchaseInventoryItem = purchaseItem?.item_id
    ? inventoryItems.find((item) => item.id === purchaseItem.item_id) ?? null
    : null;

  const toggleItem = (item: ShoppingListItem, checked: boolean) => {
    if (checked) {
      if (item.item_id) {
        setPurchaseItem(item);
      } else {
        setCheckedIds((current) =>
          current.includes(item.id) ? current : [...current, item.id],
        );
      }
      return;
    }
    setCheckedIds((current) => current.filter((id) => id !== item.id));
    setEntries((current) => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
  };

  const finishTrip = async () => {
    const parsedTotal =
      totalPaid.trim() === '' ? null : Number(totalPaid);
    if (
      parsedTotal !== null &&
      (!Number.isInteger(parsedTotal) || parsedTotal < 0)
    ) {
      return;
    }

    const tripItems = checkedIds
      .map((shoppingItemId) => {
        const shoppingItem = sortedItems.find(
          (item) => item.id === shoppingItemId,
        );
        if (!shoppingItem?.item_id) return null;
        const entry = entries[shoppingItemId];
        return {
          shopping_item_id: shoppingItemId,
          item_id: shoppingItem.item_id,
          quantity: entry?.quantity ?? shoppingItem.quantity,
          unit_price: entry?.unitPrice ?? null,
          expiry_date: entry?.expiryDate ?? null,
          brand: entry?.brand ?? null,
          size_value: entry?.sizeValue ?? null,
          size_unit: entry?.sizeUnit ?? null,
          client_op_id: entry?.clientOpId ?? crypto.randomUUID(),
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    setIsCompleting(true);
    try {
      if (tripItems.length > 0) {
        const storeIds = [
          ...new Set(
            selectedEntries
              .map((entry) => entry.storeId)
              .filter((storeId): storeId is string => Boolean(storeId)),
          ),
        ];
        await completeTripMutation.mutateAsync({
          purchase_id: purchaseId,
          store_id: storeIds[0] ?? null,
          total_paid: parsedTotal,
          purchased_at: new Date().toISOString(),
          items: tripItems,
        });
      }

      const freeTextIds = checkedIds.filter((id) => {
        const shoppingItem = sortedItems.find((item) => item.id === id);
        return Boolean(shoppingItem && !shoppingItem.item_id);
      });
      await Promise.all(
        freeTextIds.map((id) =>
          checkOffMutation.mutateAsync({ id }),
        ),
      );

      sessionStorage.removeItem(storageKey);
      window.dispatchEvent(
        new CustomEvent('homestock:notice', {
          detail: 'shopping.tripSuccess',
        }),
      );
      onClose();
    } catch {
      window.dispatchEvent(
        new CustomEvent('homestock:notice', {
          detail: 'shopping.tripError',
        }),
      );
    } finally {
      setIsCompleting(false);
      setIsFinishOpen(false);
    }
  };

  const firstStoreId =
    selectedEntries.find((entry) => entry.storeId)?.storeId ?? null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shopping-mode-title"
      className="bg-canvas fixed inset-0 z-[70] flex flex-col"
    >
      <header className="border-line bg-surface flex min-h-14 items-center justify-between gap-3 border-b px-4">
        <h1 id="shopping-mode-title" className="text-ink text-lg font-bold">
          {t('shopping.mode.title')}
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('shopping.mode.exit')}
          className="text-ink-muted hover:bg-surface-subtle inline-flex size-11 items-center justify-center rounded-control"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {sortedItems.length === 0 ? (
          <div className="text-ink-muted flex min-h-48 items-center justify-center text-center">
            {t('shopping.emptyList')}
          </div>
        ) : (
          <div className="mx-auto max-w-2xl divide-y divide-line border-b border-line">
            {sortedItems.map((item) => {
              const name = item.name ?? item.text ?? t('shopping.unnamedItem');
              const checked = checkedIds.includes(item.id);
              return (
                <label
                  key={item.id}
                  className="bg-surface flex min-h-20 cursor-pointer items-center gap-3 px-2"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => toggleItem(item, event.target.checked)}
                    aria-label={t('shopping.row.checkItem', { name })}
                    className="size-7 shrink-0 cursor-pointer accent-accent"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="text-ink block truncate text-lg font-semibold">
                      {name}
                    </span>
                    <span className="text-ink-secondary text-sm">
                      {t('shopping.mode.quantity', { quantity: item.quantity })}
                    </span>
                  </span>
                  {checked && (
                    <span className="bg-accent-soft text-accent-text rounded-pill px-2 py-1 text-xs font-semibold">
                      {t('shopping.mode.selected')}
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        )}
      </div>

      <div className="border-line bg-surface border-t pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-ink font-semibold tabular-nums">
              {t('shopping.mode.selectedCount', {
                count: checkedIds.length,
              })}
            </p>
            <p className="text-ink-secondary text-sm tabular-nums">
              {t('shopping.mode.estimatedTotal', {
                total: new Intl.NumberFormat('vi-VN', {
                  style: 'currency',
                  currency: 'VND',
                  maximumFractionDigits: 0,
                }).format(estimatedTotal),
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsFinishOpen(true)}
            disabled={checkedIds.length === 0 || isCompleting}
            className="bg-accent text-on-accent hover:bg-accent-hover inline-flex min-h-11 items-center justify-center rounded-control px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isCompleting ? (
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              t('shopping.mode.finish')
            )}
          </button>
        </div>
      </div>

      <ShoppingItemPurchaseDialog
        isOpen={Boolean(purchaseItem)}
        item={purchaseInventoryItem}
        shoppingQuantity={
          purchaseItem?.quantity ?? 1
        }
        stores={stores}
        initialStoreId={firstStoreId}
        initialEntry={
          purchaseItem ? entries[purchaseItem.id] : undefined
        }
        onClose={() => setPurchaseItem(null)}
        onConfirm={(entry) => {
          if (!purchaseItem) return;
          setEntries((current) => ({
            ...current,
            [purchaseItem.id]: entry,
          }));
          setCheckedIds((current) =>
            current.includes(purchaseItem.id)
              ? current
              : [...current, purchaseItem.id],
          );
          setPurchaseItem(null);
        }}
      />

      {isFinishOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="finish-trip-title"
          className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center"
        >
          <button
            type="button"
            aria-label={t('common.dismiss')}
            className="fixed inset-0 bg-neutral-900/40"
            onClick={() => !isCompleting && setIsFinishOpen(false)}
          />
          <div className="border-line bg-surface relative z-10 w-full max-w-md rounded-t-card border p-5 sm:rounded-card">
            <h2 id="finish-trip-title" className="text-ink text-lg font-bold">
              {t('shopping.mode.finishTitle')}
            </h2>
            <label className="mt-4 grid gap-2 text-sm font-medium text-ink">
              {t('shopping.mode.totalPaid')}
              <input
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={totalPaid}
                onChange={(event) => setTotalPaid(event.target.value)}
                className="border-line-strong bg-surface text-ink h-11 rounded-control border px-3 text-base"
              />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsFinishOpen(false)}
                disabled={isCompleting}
                className="border-line-strong text-ink hover:bg-surface-subtle inline-flex min-h-11 items-center justify-center rounded-control border px-4 text-sm font-semibold"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void finishTrip()}
                disabled={isCompleting}
                className="bg-accent text-on-accent hover:bg-accent-hover inline-flex min-h-11 items-center justify-center rounded-control px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isCompleting ? (
                  <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                ) : (
                  t('shopping.mode.confirmFinish')
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
