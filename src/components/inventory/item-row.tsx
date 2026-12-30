import {
  AlertOctagon,
  Clock,
  Minus,
  PackageOpen,
  PackageX,
  Plus,
  TrendingDown,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useHousehold } from '@/hooks/use-household';
import { useStockConsume, useStockPurchase } from '@/hooks/use-stock-mutations';
import { isExpired, isExpiringSoon } from '@/lib/inventory-validation';
import type {
  CategoryRow,
  ItemRow as HouseholdItemRow,
  LocationRow,
  LotRow,
} from '@/hooks/use-household-snapshot';
import { cn } from '@/lib/utils';

export interface InventoryItemRowProps {
  item: HouseholdItemRow;
  lots: LotRow[];
  categories: CategoryRow[];
  locations: LocationRow[];
  onOpen: (item: HouseholdItemRow) => void;
  canMutate: boolean;
  className?: string;
}

export function InventoryItemRow({
  item,
  lots,
  categories,
  locations,
  onOpen,
  canMutate,
  className,
}: InventoryItemRowProps) {
  const { t } = useTranslation();
  const { currentHouseholdId } = useHousehold();
  const consumeMutation = useStockConsume(currentHouseholdId);
  const purchaseMutation = useStockPurchase(currentHouseholdId);
  const category = categories.find(
    (candidate) => candidate.id === item.category_id,
  );
  const location = locations.find(
    (candidate) => candidate.id === item.location_id,
  );
  const activeLots = lots.filter(
    (lot) => lot.item_id === item.id && lot.quantity > 0,
  );
  const isOut = item.quantity === 0;
  const isLow =
    item.min_quantity !== null &&
    item.min_quantity !== undefined &&
    item.quantity <= item.min_quantity &&
    !isOut;
  const hasExpired = activeLots.some((lot) => isExpired(lot.effective_expiry));
  const hasExpiringSoon = activeLots.some((lot) =>
    isExpiringSoon(lot.effective_expiry),
  );
  const hasOpened = activeLots.some((lot) => lot.opened_at !== null);
  const size = [item.size_value, item.size_unit].filter(Boolean).join(' ');

  return (
    <div
      className={cn(
        'flex min-h-11 items-stretch border-b border-line bg-surface transition-colors duration-150 ease-out hover:bg-surface-subtle',
        className,
      )}
    >
      <button
        type="button"
        onClick={() => onOpen(item)}
        className="flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col justify-center px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
        aria-label={t('inventory.row.openItem', { name: item.name })}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-base font-semibold text-ink">
            {item.name}
          </span>
          {(item.brand || size) && (
            <span className="min-w-0 truncate text-sm text-ink-muted">
              {[item.brand, size].filter(Boolean).join(' · ')}
            </span>
          )}
        </div>

        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5">
          {category && (
            <span className="max-w-40 truncate rounded-pill border border-line bg-surface-subtle px-2 py-0.5 text-xs text-ink-secondary">
              {category.name}
            </span>
          )}
          {location && (
            <span className="max-w-40 truncate rounded-pill border border-line bg-surface-subtle px-2 py-0.5 text-xs text-ink-secondary">
              {location.name}
            </span>
          )}
          {isOut && (
            <span className="inline-flex min-h-6 items-center gap-1 rounded-pill bg-danger-soft px-2 text-xs font-medium text-danger-text">
              <PackageX className="size-3.5 text-danger" aria-hidden="true" />
              {t('inventory.status.outOfStock')}
            </span>
          )}
          {isLow && (
            <span className="inline-flex min-h-6 items-center gap-1 rounded-pill bg-warning-soft px-2 text-xs font-medium text-warning-text">
              <TrendingDown
                className="size-3.5 text-warning"
                aria-hidden="true"
              />
              {t('inventory.status.lowStock')}
            </span>
          )}
          {hasExpired && (
            <span className="inline-flex min-h-6 items-center gap-1 rounded-pill bg-danger-soft px-2 text-xs font-medium text-danger-text">
              <AlertOctagon
                className="size-3.5 text-danger"
                aria-hidden="true"
              />
              {t('inventory.status.expired')}
            </span>
          )}
          {!hasExpired && hasExpiringSoon && (
            <span className="inline-flex min-h-6 items-center gap-1 rounded-pill bg-warning-soft px-2 text-xs font-medium text-warning-text">
              <Clock className="size-3.5 text-warning" aria-hidden="true" />
              {t('inventory.status.expiringSoon')}
            </span>
          )}
          {hasOpened && (
            <span className="inline-flex min-h-6 items-center gap-1 rounded-pill bg-info-soft px-2 text-xs font-medium text-info-text">
              <PackageOpen className="size-3.5 text-info" aria-hidden="true" />
              {t('inventory.status.open')}
            </span>
          )}
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-2 px-2">
        <span className="w-16 text-right text-sm font-semibold text-ink tabular-nums">
          {item.quantity} {item.unit_label}
        </span>
        <button
          type="button"
          onClick={() =>
            consumeMutation.mutate({ itemId: item.id, quantity: 1 })
          }
          disabled={!canMutate || isOut || consumeMutation.isPending}
          className="inline-flex size-11 items-center justify-center rounded-control border border-line-strong text-ink transition-colors hover:bg-surface-subtle active:bg-line disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={t('inventory.row.consumeOne', { name: item.name })}
        >
          <Minus className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() =>
            purchaseMutation.mutate({ itemId: item.id, quantity: 1 })
          }
          disabled={!canMutate || purchaseMutation.isPending}
          className="inline-flex size-11 items-center justify-center rounded-control bg-accent text-on-accent transition-colors hover:bg-accent-hover active:bg-accent-active disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={t('inventory.row.purchaseOne', { name: item.name })}
        >
          <Plus className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
