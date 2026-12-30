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
import {
  useStockConsume,
  useStockPurchase,
} from '@/hooks/use-stock-mutations';
import {
  isExpired,
  isExpiringSoon,
} from '@/lib/inventory-validation';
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
  const category = categories.find((candidate) => candidate.id === item.category_id);
  const location = locations.find((candidate) => candidate.id === item.location_id);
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
  const hasExpiringSoon = activeLots.some(
    (lot) => isExpiringSoon(lot.effective_expiry),
  );
  const hasOpened = activeLots.some((lot) => lot.opened_at !== null);
  const size = [item.size_value, item.size_unit].filter(Boolean).join(' ');

  return (
    <div
      className={cn(
        'border-line bg-surface hover:bg-surface-subtle flex min-h-11 items-stretch border-b transition-colors duration-150 ease-out',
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
          <span className="text-ink truncate text-base font-semibold">
            {item.name}
          </span>
          {(item.brand || size) && (
            <span className="text-ink-muted min-w-0 truncate text-sm">
              {[item.brand, size].filter(Boolean).join(' · ')}
            </span>
          )}
        </div>

        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5">
          {category && (
            <span className="bg-surface-subtle text-ink-secondary rounded-pill border-line max-w-40 truncate border px-2 py-0.5 text-xs">
              {category.name}
            </span>
          )}
          {location && (
            <span className="bg-surface-subtle text-ink-secondary rounded-pill border-line max-w-40 truncate border px-2 py-0.5 text-xs">
              {location.name}
            </span>
          )}
          {isOut && (
            <span className="bg-danger-soft text-danger-text rounded-pill inline-flex min-h-6 items-center gap-1 px-2 text-xs font-medium">
              <PackageX className="size-3.5 text-danger" aria-hidden="true" />
              {t('inventory.status.outOfStock')}
            </span>
          )}
          {isLow && (
            <span className="bg-warning-soft text-warning-text rounded-pill inline-flex min-h-6 items-center gap-1 px-2 text-xs font-medium">
              <TrendingDown className="size-3.5 text-warning" aria-hidden="true" />
              {t('inventory.status.lowStock')}
            </span>
          )}
          {hasExpired && (
            <span className="bg-danger-soft text-danger-text rounded-pill inline-flex min-h-6 items-center gap-1 px-2 text-xs font-medium">
              <AlertOctagon className="size-3.5 text-danger" aria-hidden="true" />
              {t('inventory.status.expired')}
            </span>
          )}
          {!hasExpired && hasExpiringSoon && (
            <span className="bg-warning-soft text-warning-text rounded-pill inline-flex min-h-6 items-center gap-1 px-2 text-xs font-medium">
              <Clock className="size-3.5 text-warning" aria-hidden="true" />
              {t('inventory.status.expiringSoon')}
            </span>
          )}
          {hasOpened && (
            <span className="bg-info-soft text-info-text rounded-pill inline-flex min-h-6 items-center gap-1 px-2 text-xs font-medium">
              <PackageOpen className="size-3.5 text-info" aria-hidden="true" />
              {t('inventory.status.open')}
            </span>
          )}
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-2 px-2">
        <span className="text-ink w-16 text-right text-sm font-semibold tabular-nums">
          {item.quantity} {item.unit_label}
        </span>
        <button
          type="button"
          onClick={() => consumeMutation.mutate({ itemId: item.id, quantity: 1 })}
          disabled={!canMutate || isOut || consumeMutation.isPending}
          className="border-line-strong text-ink hover:bg-surface-subtle active:bg-line inline-flex size-11 items-center justify-center rounded-control border transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={t('inventory.row.consumeOne', { name: item.name })}
        >
          <Minus className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => purchaseMutation.mutate({ itemId: item.id, quantity: 1 })}
          disabled={!canMutate || purchaseMutation.isPending}
          className="bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active inline-flex size-11 items-center justify-center rounded-control transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={t('inventory.row.purchaseOne', { name: item.name })}
        >
          <Plus className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
