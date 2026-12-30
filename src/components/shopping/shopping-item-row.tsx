import { Minus, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CategoryRow } from '@/hooks/use-household-snapshot';
import type { ShoppingListItem } from '@/hooks/use-shopping-list';
import { cn } from '@/lib/utils';

export interface ShoppingItemRowProps {
  item: ShoppingListItem;
  categories: readonly CategoryRow[];
  canMutate: boolean;
  onQuantityChange: (quantity: number) => void;
  onDismiss: () => void;
  onCheck?: (checked: boolean) => void;
  checked?: boolean;
  className?: string;
}

export function ShoppingItemRow({
  item,
  categories,
  canMutate,
  onQuantityChange,
  onDismiss,
  onCheck,
  checked = false,
  className,
}: ShoppingItemRowProps) {
  const { t } = useTranslation();
  const name = item.name ?? item.text ?? t('shopping.unnamedItem');
  const category = categories.find(
    (candidate) => candidate.id === item.category_id,
  );

  return (
    <div
      className={cn(
        'flex min-h-14 items-stretch border-b border-line bg-surface',
        className,
      )}
    >
      {onCheck ? (
        <label className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => onCheck(event.target.checked)}
            disabled={!canMutate}
            aria-label={t('shopping.row.checkItem', { name })}
            className="size-6 cursor-pointer accent-accent"
          />
        </label>
      ) : (
        <span
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center"
          aria-hidden="true"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col justify-center py-2 pr-1">
        <p className="truncate text-base font-semibold text-ink">{name}</p>
        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5">
          {category && (
            <span className="max-w-40 truncate rounded-pill border border-line bg-surface-subtle px-2 py-0.5 text-xs text-ink-secondary">
              {category.name}
            </span>
          )}
          <span
            className={cn(
              'rounded-pill px-2 py-0.5 text-xs font-medium',
              item.source === 'auto'
                ? 'bg-warning-soft text-warning-text'
                : 'bg-accent-soft text-accent-text',
            )}
          >
            {item.source === 'auto'
              ? t('shopping.source.auto')
              : t('shopping.source.manual')}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 px-1">
        <button
          type="button"
          onClick={() => onQuantityChange(Math.max(1, item.quantity - 1))}
          disabled={!canMutate || item.quantity <= 1}
          aria-label={t('shopping.row.decreaseQuantity', { name })}
          className="inline-flex size-11 items-center justify-center rounded-control border border-line-strong text-ink transition-colors hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Minus className="size-5" aria-hidden="true" />
        </button>
        <span
          className="w-7 text-center text-base font-semibold text-ink tabular-nums"
          aria-label={t('shopping.row.quantityValue', {
            name,
            quantity: item.quantity,
          })}
        >
          {item.quantity}
        </span>
        <button
          type="button"
          onClick={() => onQuantityChange(item.quantity + 1)}
          disabled={!canMutate}
          aria-label={t('shopping.row.increaseQuantity', { name })}
          className="inline-flex size-11 items-center justify-center rounded-control border border-line-strong text-ink transition-colors hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onDismiss}
          disabled={!canMutate}
          aria-label={t('shopping.row.dismissItem', { name })}
          className="inline-flex size-11 items-center justify-center rounded-control text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
