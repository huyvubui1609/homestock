import { useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import {
  AlertTriangle,
  Barcode,
  Clock3,
  PackagePlus,
  ShoppingCart,
  Trash2,
  Minus,
  Plus,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useHousehold } from '@/hooks/use-household';
import { useNeedsAttention } from '@/hooks/use-needs-attention';
import {
  useAddShoppingItem,
  useUpdateShoppingQuantity,
} from '@/hooks/use-shopping-mutations';
import { useStockConsume } from '@/hooks/use-stock-mutations';
import { useHouseholdSnapshot } from '@/hooks/use-household-snapshot';
import { ItemDetailDialog } from '@/components/inventory/item-detail-dialog';

export function NeedsAttentionView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentHouseholdId, currentHousehold } = useHousehold();
  const snapshot = useHouseholdSnapshot(currentHouseholdId);
  const attention = useNeedsAttention(currentHouseholdId);
  const addShoppingItem = useAddShoppingItem(currentHouseholdId);
  const updateShoppingQuantity = useUpdateShoppingQuantity(currentHouseholdId);
  const consumeStock = useStockConsume(currentHouseholdId);
  const [discardItemId, setDiscardItemId] = useState<string | null>(null);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return t('needsAttention.greetingMorning');
    if (hour < 18) return t('needsAttention.greetingAfternoon');
    return t('needsAttention.greetingEvening');
  }, [t]);

  if (attention.isLoading) {
    return (
      <div className="flex min-h-48 items-center justify-center text-ink-muted">
        {t('common.loading')}
      </div>
    );
  }

  if (attention.error) {
    return (
      <div className="rounded-card border border-danger-border bg-danger-soft p-4">
        <p className="text-sm text-danger-text">
          {t('needsAttention.loadError')}
        </p>
        <button
          type="button"
          onClick={() => void attention.refetch()}
          className="mt-3 min-h-11 rounded-control border border-line-strong bg-surface px-4 text-sm font-semibold"
        >
          {t('common.retry')}
        </button>
      </div>
    );
  }

  const data = attention.data;
  const hasAttention =
    (data?.expired.length ?? 0) +
      (data?.expiring_soon.length ?? 0) +
      (data?.opened_past_pao.length ?? 0) +
      (data?.low_stock.length ?? 0) +
      (data?.out_of_stock.length ?? 0) >
    0;

  const discardItem = discardItemId
    ? snapshot.items.find((item) => item.id === discardItemId)
    : null;

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm text-ink-muted">{greeting}</p>
        <h1 className="text-xl font-bold text-ink sm:text-2xl">
          {currentHousehold?.name ?? t('needsAttention.title')}
        </h1>
      </header>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(new Event('homestock:open-scanner'))
          }
          className="inline-flex min-h-16 flex-col items-center justify-center gap-1 rounded-card border border-line-strong bg-surface px-2 text-sm font-semibold text-ink hover:bg-surface-subtle"
        >
          <Barcode className="size-5" aria-hidden="true" />
          {t('needsAttention.quickScan')}
        </button>
        <button
          type="button"
          onClick={() => {
            void navigate({ to: '/inventory' });
            window.dispatchEvent(new Event('homestock:add-item'));
          }}
          className="inline-flex min-h-16 flex-col items-center justify-center gap-1 rounded-card border border-line-strong bg-surface px-2 text-sm font-semibold text-ink hover:bg-surface-subtle"
        >
          <PackagePlus className="size-5" aria-hidden="true" />
          {t('needsAttention.quickAdd')}
        </button>
        <button
          type="button"
          onClick={() => void navigate({ to: '/shopping' })}
          className="inline-flex min-h-16 flex-col items-center justify-center gap-1 rounded-card border border-line-strong bg-surface px-2 text-sm font-semibold text-ink hover:bg-surface-subtle"
        >
          <ShoppingCart className="size-5" aria-hidden="true" />
          {t('needsAttention.quickShopping')}
        </button>
      </div>

      {!hasAttention ? (
        <div className="rounded-card border border-line bg-surface p-6 text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-success-soft text-success-text">
            <Clock3 className="size-6" aria-hidden="true" />
          </div>
          <p className="font-bold text-ink">
            {t('needsAttention.emptyAllGood')}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {data?.expired.map((lot) => (
            <article
              key={lot.lot_id}
              className="rounded-card border border-danger-border bg-danger-soft p-4"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="size-5 shrink-0 text-danger-text"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-danger-text">
                    {t('status.expired')}
                  </p>
                  <p className="truncate font-semibold text-ink">
                    {lot.item_name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDiscardItemId(lot.item_id)}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-control border border-danger-border bg-surface px-3 text-sm font-semibold text-danger-text"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  {t('needsAttention.discard')}
                </button>
              </div>
            </article>
          ))}

          {data?.out_of_stock.map((item) => (
            <article
              key={item.item_id}
              className="rounded-card border border-danger-border bg-danger-soft p-4"
            >
              <div className="flex items-start gap-3">
                <Minus
                  className="size-5 shrink-0 text-danger-text"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-danger-text">
                    {t('status.outOfStock')}
                  </p>
                  <p className="truncate font-semibold text-ink">
                    {item.item_name}
                  </p>
                </div>
              </div>
            </article>
          ))}

          {data?.expiring_soon.map((lot) => (
            <article
              key={lot.lot_id}
              className="rounded-card border border-warning-border bg-warning-soft p-4"
            >
              <div className="flex items-start gap-3">
                <Clock3
                  className="size-5 shrink-0 text-warning-text"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-warning-text">
                    {t('status.expiringSoon')}
                  </p>
                  <p className="truncate font-semibold text-ink">
                    {lot.item_name}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={consumeStock.isPending}
                  onClick={() =>
                    consumeStock.mutate({ itemId: lot.item_id, quantity: 1 })
                  }
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-control border border-warning-border bg-surface px-3 text-sm font-semibold text-warning-text"
                >
                  <Minus className="size-4" aria-hidden="true" />
                  {t('needsAttention.consumeOne')}
                </button>
              </div>
            </article>
          ))}

          {data?.low_stock.map((item) => (
            <article
              key={item.item_id}
              className="rounded-card border border-warning-border bg-warning-soft p-4"
            >
              <div className="flex items-start gap-3">
                <ShoppingCart
                  className="size-5 shrink-0 text-warning-text"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-warning-text">
                    {t('status.lowStock')}
                  </p>
                  <p className="truncate font-semibold text-ink">
                    {item.item_name}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={
                    addShoppingItem.isPending ||
                    updateShoppingQuantity.isPending
                  }
                  onClick={() => {
                    const quantity = Math.max(
                      1,
                      (item.restock_to ?? (item.min_quantity ?? 0) + 1) -
                        item.quantity,
                    );
                    if (item.shopping_list_item_id) {
                      updateShoppingQuantity.mutate({
                        id: item.shopping_list_item_id,
                        shoppingItemId: item.shopping_list_item_id,
                        quantity,
                      });
                    } else {
                      addShoppingItem.mutate({
                        itemId: item.item_id,
                        quantity,
                      });
                    }
                  }}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-control border border-warning-border bg-surface px-3 text-sm font-semibold text-warning-text"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {t('needsAttention.addToShopping')}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {discardItem && (
        <ItemDetailDialog
          isOpen
          item={discardItem}
          householdId={currentHouseholdId ?? ''}
          lots={snapshot.lots.filter((lot) => lot.item_id === discardItem.id)}
          categories={snapshot.categories}
          locations={snapshot.locations}
          persons={snapshot.persons}
          itemPersons={snapshot.itemPersons}
          canMutate
          onClose={() => setDiscardItemId(null)}
          onEdit={() => setDiscardItemId(null)}
        />
      )}
    </div>
  );
}
