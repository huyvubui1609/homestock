import { useMemo, useState } from 'react';
import { Loader2, Plus, ShoppingCart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/shell/empty-state';
import { ShoppingItemRow } from '@/components/shopping/shopping-item-row';
import { ShoppingModeView } from '@/components/shopping/shopping-mode-view';
import { useHousehold } from '@/hooks/use-household';
import { useHouseholdSnapshot } from '@/hooks/use-household-snapshot';
import { useShoppingList } from '@/hooks/use-shopping-list';
import {
  useAddShoppingItem,
  useCheckOffShoppingItem,
  useDismissShoppingItem,
  useUpdateShoppingQuantity,
} from '@/hooks/use-shopping-mutations';
import {
  groupShoppingItemsByCategory,
  sortShoppingItems,
} from '@/lib/shopping-validation';
import { cn } from '@/lib/utils';

type ShoppingFilter = 'open' | 'recent';
type ShoppingGrouping = 'category' | 'flat';

export function ShoppingView() {
  const { t } = useTranslation();
  const { currentHouseholdId } = useHousehold();
  const {
    items,
    recentItems,
    isLoading,
    error,
    refetch,
  } = useShoppingList(currentHouseholdId);
  const {
    items: inventoryItems,
    categories,
    stores,
    callerRole,
  } = useHouseholdSnapshot(currentHouseholdId);
  const addMutation = useAddShoppingItem(currentHouseholdId);
  const updateMutation = useUpdateShoppingQuantity(currentHouseholdId);
  const dismissMutation = useDismissShoppingItem(currentHouseholdId);
  const checkOffMutation = useCheckOffShoppingItem(currentHouseholdId);
  const [filter, setFilter] = useState<ShoppingFilter>('open');
  const [grouping, setGrouping] = useState<ShoppingGrouping>('category');
  const [quickText, setQuickText] = useState('');
  const [quickQuantity, setQuickQuantity] = useState(1);
  const [isModeOpen, setIsModeOpen] = useState(false);
  const canMutate =
    callerRole === 'owner' ||
    callerRole === 'admin' ||
    callerRole === 'member';

  const openItems = useMemo(() => sortShoppingItems(items), [items]);
  const groupedItems = useMemo(
    () =>
      grouping === 'category'
        ? groupShoppingItemsByCategory(
            openItems,
            categories,
            t('shopping.group.uncategorized'),
          )
        : [
            {
              id: 'all',
              label: t('shopping.group.all'),
              items: openItems,
            },
          ],
    [categories, grouping, openItems, t],
  );

  if (!currentHouseholdId) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title={t('household.noHouseholdsTitle')}
        description={t('household.noHouseholdsDescription')}
        actionLabel={t('household.createFirstHouseholdAction')}
        onAction={() => undefined}
      />
    );
  }

  if (isLoading && items.length === 0) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <Loader2 className="text-accent size-6 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="border-danger-border bg-danger-soft text-danger-text rounded-card border p-4"
      >
        <p>{t('shopping.loadError')}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="border-danger-border text-danger-text mt-3 inline-flex min-h-11 items-center justify-center rounded-control border px-4 text-sm font-semibold"
        >
          {t('common.retry')}
        </button>
      </div>
    );
  }

  const addQuickItem = () => {
    const trimmedText = quickText.trim();
    if (!trimmedText) return;
    const matchedItem = inventoryItems.find(
      (item) =>
        item.name.trim().toLocaleLowerCase('vi') ===
        trimmedText.toLocaleLowerCase('vi'),
    );
    addMutation.mutate({
      itemId: matchedItem?.id ?? null,
      text: matchedItem ? null : trimmedText,
      quantity: quickQuantity,
    });
    setQuickText('');
    setQuickQuantity(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-ink text-xl font-bold sm:text-2xl">
            {t('shopping.title')}
          </h1>
          <span className="bg-accent-soft text-accent-text rounded-pill min-w-7 px-2 py-1 text-center text-sm font-semibold tabular-nums">
            {items.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsModeOpen(true)}
          disabled={items.length === 0}
          className="bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShoppingCart className="size-5" aria-hidden="true" />
          {t('shopping.mode.enter')}
        </button>
      </div>

      <div
        role="tablist"
        aria-label={t('shopping.filterLabel')}
        className="border-line flex gap-1.5 border-b"
      >
        {(['open', 'recent'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={filter === tab}
            onClick={() => setFilter(tab)}
            className={cn(
              'inline-flex min-h-11 items-center px-3 text-sm font-semibold transition-colors',
              filter === tab
                ? 'border-accent text-accent border-b-2'
                : 'text-ink-secondary hover:text-ink border-b-2 border-transparent',
            )}
          >
            {tab === 'open'
              ? t('shopping.filters.open')
              : t('shopping.filters.recent')}
          </button>
        ))}
      </div>

      {filter === 'open' ? (
        <>
          <section aria-labelledby="quick-add-title" className="space-y-3">
            <h2 id="quick-add-title" className="text-ink text-base font-semibold">
              {t('shopping.quickAdd.title')}
            </h2>
            <div className="flex items-end gap-2">
              <label className="grid min-w-0 flex-1 gap-2 text-sm font-medium text-ink">
                {t('shopping.quickAdd.item')}
                <input
                  list="shopping-inventory-items"
                  id="shopping-quick-input"
                  value={quickText}
                  onChange={(event) => setQuickText(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') addQuickItem();
                  }}
                  placeholder={t('shopping.quickAdd.placeholder')}
                  className="border-line-strong bg-surface text-ink h-11 w-full rounded-control border px-3 text-base"
                />
                <datalist id="shopping-inventory-items">
                  {inventoryItems.map((item) => (
                    <option key={item.id} value={item.name} />
                  ))}
                </datalist>
              </label>
              <label className="grid w-20 gap-2 text-sm font-medium text-ink">
                {t('shopping.quickAdd.quantity')}
                <input
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  value={quickQuantity}
                  onChange={(event) =>
                    setQuickQuantity(Math.max(1, Number(event.target.value) || 1))
                  }
                  className="border-line-strong bg-surface text-ink h-11 w-full rounded-control border px-2 text-center text-base tabular-nums"
                />
              </label>
              <button
                type="button"
                onClick={addQuickItem}
                disabled={!quickText.trim() || addMutation.isPending}
                aria-label={t('shopping.quickAdd.add')}
                className="bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active inline-flex size-11 shrink-0 items-center justify-center rounded-control disabled:cursor-not-allowed disabled:opacity-50"
              >
                {addMutation.isPending ? (
                  <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="size-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </section>

          {openItems.length === 0 ? (
            <EmptyState
              icon={ShoppingCart}
              title={t('shopping.emptyTitle')}
              description={t('shopping.emptyDescription')}
              actionLabel={t('shopping.emptyAction')}
              onAction={() =>
                document.getElementById('shopping-quick-input')?.focus()
              }
            />
          ) : (
            <section className="space-y-3" aria-label={t('shopping.listLabel')}>
              <label className="text-ink flex min-h-11 items-center justify-between gap-3 text-sm font-medium">
                {t('shopping.group.label')}
                <select
                  value={grouping}
                  onChange={(event) =>
                    setGrouping(event.target.value as ShoppingGrouping)
                  }
                  className="border-line-strong bg-surface text-ink h-11 rounded-control border px-3 text-base"
                >
                  <option value="category">{t('shopping.group.category')}</option>
                  <option value="flat">{t('shopping.group.flat')}</option>
                </select>
              </label>

              {groupedItems.map((group) => (
                <div key={group.id}>
                  {grouping === 'category' && (
                    <h3 className="text-ink-secondary mb-1 text-sm font-semibold">
                      {group.label}
                    </h3>
                  )}
                  <div className="overflow-hidden rounded-card border border-line">
                    {group.items.map((item) => (
                      <ShoppingItemRow
                        key={item.id}
                        item={item}
                        categories={categories}
                        canMutate={canMutate}
                        checked={false}
                        onCheck={(checked) => {
                          if (checked) {
                            checkOffMutation.mutate({ id: item.id });
                          }
                        }}
                        onQuantityChange={(quantity) =>
                          updateMutation.mutate({ id: item.id, quantity })
                        }
                        onDismiss={() =>
                          dismissMutation.mutate({ id: item.id })
                        }
                      />
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}
        </>
      ) : (
        <section aria-label={t('shopping.filters.recent')}>
          {recentItems.length === 0 ? (
            <div className="text-ink-muted flex min-h-48 items-center justify-center text-center text-sm">
              {t('shopping.recentEmpty')}
            </div>
          ) : (
            <div className="overflow-hidden rounded-card border border-line">
              {sortShoppingItems(recentItems).map((item) => {
                const name =
                  item.name ?? item.text ?? t('shopping.unnamedItem');
                return (
                  <div
                    key={item.id}
                    className="border-line flex min-h-14 items-center border-b px-3 py-2 last:border-b-0"
                  >
                    <span className="text-ink min-w-0 flex-1 truncate text-base font-semibold">
                      {name}
                    </span>
                    <span className="text-ink-secondary text-sm tabular-nums">
                      × {item.quantity}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {isModeOpen && (
        <ShoppingModeView
          householdId={currentHouseholdId}
          items={openItems}
          inventoryItems={inventoryItems}
          stores={stores}
          onClose={() => setIsModeOpen(false)}
        />
      )}
    </div>
  );
}
