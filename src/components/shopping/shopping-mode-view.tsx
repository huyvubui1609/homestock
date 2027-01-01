import { useEffect, useMemo, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ItemRow, StoreRow } from '@/hooks/use-household-snapshot';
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
import { NativeDialog } from '@/components/native-dialog';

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
  const [purchaseId, setPurchaseId] = useState<string>(() =>
    crypto.randomUUID(),
  );
  const [entries, setEntries] = useState<Record<string, ShoppingPurchaseEntry>>(
    {},
  );
  const [purchaseItem, setPurchaseItem] = useState<ShoppingListItem | null>(
    null,
  );
  const [isFinishOpen, setIsFinishOpen] = useState(false);
  const [totalPaid, setTotalPaid] = useState('');
  const [isCompleting, setIsCompleting] = useState(false);
  const [hasLoadedProgress, setHasLoadedProgress] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (!saved) return;
      const progress = JSON.parse(saved) as ShoppingModeProgress;
      setCheckedIds(
        Array.isArray(progress.checkedIds) ? progress.checkedIds : [],
      );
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
    ? (inventoryItems.find((item) => item.id === purchaseItem.item_id) ?? null)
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
    const parsedTotal = totalPaid.trim() === '' ? null : Number(totalPaid);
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
        freeTextIds.map((id) => checkOffMutation.mutateAsync({ id })),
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
    <NativeDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      ariaLabelledby="shopping-mode-title"
      closeOnBackdrop={false}
      className="flex flex-col bg-canvas"
    >
      <header className="flex min-h-14 items-center justify-between gap-3 border-b border-line bg-surface px-4">
        <h1 id="shopping-mode-title" className="text-lg font-bold text-ink">
          {t('shopping.mode.title')}
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('shopping.mode.exit')}
          className="inline-flex size-11 items-center justify-center rounded-control text-ink-muted hover:bg-surface-subtle"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {sortedItems.length === 0 ? (
          <div className="flex min-h-48 items-center justify-center text-center text-ink-muted">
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
                  className="flex min-h-20 cursor-pointer items-center gap-3 bg-surface px-2"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => toggleItem(item, event.target.checked)}
                    aria-label={t('shopping.row.checkItem', { name })}
                    className="size-7 shrink-0 cursor-pointer accent-accent"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-semibold text-ink">
                      {name}
                    </span>
                    <span className="text-sm text-ink-secondary">
                      {t('shopping.mode.quantity', { quantity: item.quantity })}
                    </span>
                  </span>
                  {checked && (
                    <span className="rounded-pill bg-accent-soft px-2 py-1 text-xs font-semibold text-accent-text">
                      {t('shopping.mode.selected')}
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        )}
      </div>

      <div className="border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink tabular-nums">
              {t('shopping.mode.selectedCount', {
                count: checkedIds.length,
              })}
            </p>
            <p className="text-sm text-ink-secondary tabular-nums">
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
            className="inline-flex min-h-11 items-center justify-center rounded-control bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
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
        shoppingQuantity={purchaseItem?.quantity ?? 1}
        stores={stores}
        initialStoreId={firstStoreId}
        initialEntry={purchaseItem ? entries[purchaseItem.id] : undefined}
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
        <NativeDialog
          open
          onOpenChange={(open) => {
            if (!open && !isCompleting) setIsFinishOpen(false);
          }}
          ariaLabelledby="finish-trip-title"
          closeOnEscape={!isCompleting}
          closeOnBackdrop={!isCompleting}
          className="flex items-end justify-center sm:items-center"
        >
          <div className="relative z-10 w-full max-w-md rounded-t-card border border-line bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-card">
            <h2 id="finish-trip-title" className="text-lg font-bold text-ink">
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
                className="h-11 rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
              />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsFinishOpen(false)}
                disabled={isCompleting}
                className="inline-flex min-h-11 items-center justify-center rounded-control border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-surface-subtle"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void finishTrip()}
                disabled={isCompleting}
                className="inline-flex min-h-11 items-center justify-center rounded-control bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isCompleting ? (
                  <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                ) : (
                  t('shopping.mode.confirmFinish')
                )}
              </button>
            </div>
          </div>
        </NativeDialog>
      )}
    </NativeDialog>
  );
}
