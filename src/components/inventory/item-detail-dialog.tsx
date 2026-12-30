import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertOctagon,
  Archive,
  Clock,
  PackageOpen,
  Pencil,
  Scale,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useArchiveItem } from '@/hooks/use-item-mutations';
import {
  useStockAdjust,
  useStockDiscard,
  useStockOpen,
} from '@/hooks/use-stock-mutations';
import type {
  CategoryRow,
  ItemPersonRow,
  ItemRow,
  LocationRow,
  LotRow,
  PersonRow,
} from '@/hooks/use-household-snapshot';
import { supabase } from '@/lib/supabase';
import type { StockMovement } from '@/hooks/use-stock-mutations';
import { getLotStatuses } from '@/lib/inventory-validation';
import { cn } from '@/lib/utils';
import { ImagePicker } from '@/components/inventory/image-picker';
import { useUpdateItem } from '@/hooks/use-item-mutations';

export interface ItemDetailDialogProps {
  isOpen: boolean;
  item: ItemRow;
  householdId: string;
  lots: LotRow[];
  categories: CategoryRow[];
  locations: LocationRow[];
  persons: PersonRow[];
  itemPersons: ItemPersonRow[];
  canMutate: boolean;
  onClose: () => void;
  onEdit: (item: ItemRow) => void;
}

type LotAction = { type: 'discard'; lot: LotRow } | { type: 'adjust' } | null;

function formatDate(value: string | null, fallback = '') {
  if (!value) return fallback;
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return fallback;
  return new Intl.DateTimeFormat('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function ItemDetailDialog({
  isOpen,
  item,
  householdId,
  lots,
  categories,
  locations,
  persons,
  itemPersons,
  canMutate,
  onClose,
  onEdit,
}: ItemDetailDialogProps) {
  const { t } = useTranslation();
  const openMutation = useStockOpen(householdId);
  const discardMutation = useStockDiscard(householdId);
  const adjustMutation = useStockAdjust(householdId);
  const archiveMutation = useArchiveItem(householdId);
  const updateMutation = useUpdateItem(householdId);
  const [lotAction, setLotAction] = useState<LotAction>(null);
  const [actionQuantity, setActionQuantity] = useState('1');
  const [actionReason, setActionReason] = useState('expired');
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);

  const movementsQuery = useQuery({
    queryKey: ['inventory', householdId, 'movements', item.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stock_movements')
        .select('*')
        .eq('household_id', householdId)
        .eq('item_id', item.id)
        .order('occurred_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as StockMovement[];
    },
    enabled: isOpen,
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (lotAction) setLotAction(null);
        else if (showArchiveConfirm) setShowArchiveConfirm(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, lotAction, onClose, showArchiveConfirm]);

  useEffect(() => {
    setLotAction(null);
    setShowArchiveConfirm(false);
  }, [item.id, isOpen]);

  if (!isOpen) return null;

  const category = categories.find(
    (candidate) => candidate.id === item.category_id,
  );
  const location = locations.find(
    (candidate) => candidate.id === item.location_id,
  );
  const assignedPersons = itemPersons
    .map(
      (relation) =>
        persons.find((person) => person.id === relation.person_id)?.name,
    )
    .filter((name): name is string => Boolean(name));
  const activeLots = lots.filter((lot) => lot.quantity > 0);
  const size = [item.size_value, item.size_unit].filter(Boolean).join(' ');

  const submitLotAction = async () => {
    if (!lotAction) return;
    if (lotAction.type === 'discard') {
      const quantity = Number(actionQuantity);
      if (!Number.isInteger(quantity) || quantity < 1) return;
      await discardMutation.mutateAsync({
        itemId: item.id,
        lotId: lotAction.lot.id,
        quantity,
        reason: actionReason,
      });
    } else {
      const newQuantity = Number(actionQuantity);
      if (!Number.isInteger(newQuantity) || newQuantity < 0) return;
      await adjustMutation.mutateAsync({
        itemId: item.id,
        newQuantity,
        reason: actionReason,
      });
    }
    setLotAction(null);
  };

  const confirmArchive = async () => {
    await archiveMutation.mutateAsync(item.id);
    setShowArchiveConfirm(false);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-detail-title"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
    >
      <button
        type="button"
        aria-label={t('common.dismiss')}
        className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-card border border-b-0 border-line bg-surface sm:max-w-2xl sm:rounded-card sm:border-b">
        <div className="flex min-h-14 items-center justify-between border-b border-line px-4">
          <div className="min-w-0">
            <h2
              id="item-detail-title"
              className="truncate text-lg font-bold text-ink"
            >
              {item.name}
            </h2>
            <p className="truncate text-xs text-ink-muted">
              {[category?.name, location?.name].filter(Boolean).join(' · ')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.dismiss')}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-ink-muted hover:bg-surface-subtle"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 overflow-y-auto p-4">
          <section
            aria-labelledby="item-information-title"
            className="space-y-3"
          >
            <h3
              id="item-information-title"
              className="text-sm font-bold text-ink"
            >
              {t('inventory.detail.information')}
            </h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
              {item.brand && (
                <div>
                  <dt className="text-ink-muted">
                    {t('inventory.form.brand')}
                  </dt>
                  <dd className="font-medium break-words text-ink">
                    {item.brand}
                  </dd>
                </div>
              )}
              {size && (
                <div>
                  <dt className="text-ink-muted">{t('inventory.form.size')}</dt>
                  <dd className="font-medium text-ink">{size}</dd>
                </div>
              )}
              <div>
                <dt className="text-ink-muted">
                  {t('inventory.form.unitLabel')}
                </dt>
                <dd className="font-medium text-ink">{item.unit_label}</dd>
              </div>
              {item.barcode && (
                <div>
                  <dt className="text-ink-muted">
                    {t('inventory.form.barcode')}
                  </dt>
                  <dd className="font-medium break-all text-ink">
                    {item.barcode}
                  </dd>
                </div>
              )}
              {assignedPersons.length > 0 && (
                <div className="col-span-2">
                  <dt className="text-ink-muted">
                    {t('inventory.form.persons')}
                  </dt>
                  <dd className="font-medium text-ink">
                    {assignedPersons.join(', ')}
                  </dd>
                </div>
              )}
              {item.note && (
                <div className="col-span-2 sm:col-span-3">
                  <dt className="text-ink-muted">{t('inventory.form.note')}</dt>
                  <dd className="break-words whitespace-pre-wrap text-ink">
                    {item.note}
                  </dd>
                </div>
              )}
            </dl>
            <div className="mt-3">
              <ImagePicker
                householdId={householdId}
                itemId={item.id}
                imagePath={item.image_path}
                disabled={!canMutate}
                onChange={(imagePath) => {
                  void updateMutation.mutateAsync({
                    item,
                    metadata: { image_path: imagePath },
                    person_ids: itemPersons.map(
                      (relation) => relation.person_id,
                    ),
                  });
                }}
              />
            </div>
          </section>

          <section aria-labelledby="stock-summary-title" className="mt-5">
            <h3
              id="stock-summary-title"
              className="mb-2 text-sm font-bold text-ink"
            >
              {t('inventory.detail.stockSummary')}
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-control border border-line p-3">
                <p className="text-xs text-ink-muted">
                  {t('inventory.detail.quantity')}
                </p>
                <p className="text-lg font-bold text-ink tabular-nums">
                  {item.quantity} {item.unit_label}
                </p>
              </div>
              <div className="rounded-control border border-line p-3">
                <p className="text-xs text-ink-muted">
                  {t('inventory.detail.minimum')}
                </p>
                <p className="text-lg font-bold text-ink tabular-nums">
                  {item.min_quantity ?? '—'}
                </p>
              </div>
              <div className="rounded-control border border-line p-3">
                <p className="text-xs text-ink-muted">
                  {t('inventory.detail.restockTo')}
                </p>
                <p className="text-lg font-bold text-ink tabular-nums">
                  {item.restock_to ?? '—'}
                </p>
              </div>
            </div>
          </section>

          {(item.track_expiry || activeLots.length > 0) && (
            <section aria-labelledby="lot-list-title" className="mt-5">
              <h3
                id="lot-list-title"
                className="mb-2 text-sm font-bold text-ink"
              >
                {t('inventory.detail.lots')}
              </h3>
              {activeLots.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  {t('inventory.detail.noLots')}
                </p>
              ) : (
                <div className="divide-y divide-line overflow-hidden rounded-control border border-line">
                  {activeLots.map((lot) => {
                    const statuses = getLotStatuses(lot);
                    return (
                      <div key={lot.id} className="p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-ink tabular-nums">
                              {lot.quantity} {item.unit_label}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {t('inventory.detail.printedExpiry')}:{' '}
                              {formatDate(
                                lot.expiry_date,
                                t('inventory.detail.notSet'),
                              )}
                            </p>
                            {lot.opened_at && (
                              <p className="text-xs text-ink-muted">
                                {t('inventory.detail.openedAt')}:{' '}
                                {formatDate(lot.opened_at)}
                              </p>
                            )}
                            {lot.effective_expiry && (
                              <p className="text-xs text-ink-muted">
                                {t('inventory.detail.effectiveExpiry')}:{' '}
                                {formatDate(lot.effective_expiry)}
                              </p>
                            )}
                            {statuses.length > 0 && (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {statuses.map((status) => (
                                  <span
                                    key={status}
                                    className={cn(
                                      'inline-flex min-h-6 items-center gap-1 rounded-pill px-2 text-xs font-medium',
                                      status === 'expired'
                                        ? 'bg-danger-soft text-danger-text'
                                        : status === 'expiring_soon'
                                          ? 'bg-warning-soft text-warning-text'
                                          : 'bg-info-soft text-info-text',
                                    )}
                                  >
                                    {status === 'expired' ? (
                                      <AlertOctagon
                                        className="size-3.5 text-danger"
                                        aria-hidden="true"
                                      />
                                    ) : status === 'expiring_soon' ? (
                                      <Clock
                                        className="size-3.5 text-warning"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <PackageOpen
                                        className="size-3.5 text-info"
                                        aria-hidden="true"
                                      />
                                    )}
                                    {t(
                                      `inventory.status.${status === 'expiring_soon' ? 'expiringSoon' : status === 'expired' ? 'expired' : 'open'}`,
                                    )}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          {canMutate && (
                            <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  openMutation.mutate({
                                    itemId: item.id,
                                    lotId: lot.id,
                                  })
                                }
                                disabled={
                                  lot.opened_at !== null ||
                                  openMutation.isPending
                                }
                                className="inline-flex min-h-11 items-center gap-1 rounded-control border border-line-strong px-3 text-xs font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <PackageOpen
                                  className="size-4"
                                  aria-hidden="true"
                                />
                                {t('inventory.detail.openOne')}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActionQuantity('1');
                                  setActionReason('expired');
                                  setLotAction({ type: 'discard', lot });
                                }}
                                className="inline-flex min-h-11 items-center gap-1 rounded-control border border-line-strong px-3 text-xs font-semibold text-danger"
                              >
                                <Trash2 className="size-4" aria-hidden="true" />
                                {t('inventory.detail.discard')}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {canMutate && (
            <section className="mt-4">
              <button
                type="button"
                onClick={() => {
                  setActionQuantity(String(item.quantity));
                  setActionReason('counted');
                  setLotAction({ type: 'adjust' });
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line-strong px-4 text-sm font-semibold text-ink"
              >
                <Scale className="size-4" aria-hidden="true" />
                {t('inventory.detail.adjust')}
              </button>
            </section>
          )}

          <section aria-labelledby="movement-history-title" className="mt-5">
            <h3
              id="movement-history-title"
              className="mb-2 text-sm font-bold text-ink"
            >
              {t('inventory.detail.history')}
            </h3>
            {movementsQuery.isLoading ? (
              <p className="text-sm text-ink-muted">{t('common.loading')}</p>
            ) : movementsQuery.isError ? (
              <p className="text-sm text-danger-text">
                {t('inventory.detail.historyError')}
              </p>
            ) : movementsQuery.data?.length ? (
              <ul className="divide-y divide-line rounded-control border border-line">
                {movementsQuery.data.map((movement) => (
                  <li
                    key={movement.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-ink">
                      {t(`inventory.movements.${movement.type}`)}
                    </span>
                    <span className="text-ink-muted tabular-nums">
                      {movement.delta > 0 ? '+' : ''}
                      {movement.delta}
                    </span>
                    <time
                      className="text-xs text-ink-muted tabular-nums"
                      dateTime={movement.occurred_at}
                    >
                      {formatDate(movement.occurred_at)}
                    </time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">
                {t('inventory.detail.noHistory')}
              </p>
            )}
          </section>
        </div>

        {canMutate && (
          <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">
            <button
              type="button"
              onClick={() => setShowArchiveConfirm(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-control px-3 text-sm font-semibold text-danger"
            >
              <Archive className="size-4" aria-hidden="true" />
              {t('inventory.detail.archive')}
            </button>
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="inline-flex min-h-11 items-center gap-2 rounded-control bg-accent px-4 text-sm font-semibold text-on-accent"
            >
              <Pencil className="size-4" aria-hidden="true" />
              {t('inventory.detail.edit')}
            </button>
          </div>
        )}
      </div>

      {lotAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lot-action-title"
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label={t('common.dismiss')}
            className="absolute inset-0 bg-neutral-900/40"
            onClick={() => setLotAction(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-card border border-line bg-surface p-4">
            <h3 id="lot-action-title" className="text-base font-bold text-ink">
              {lotAction.type === 'discard'
                ? t('inventory.detail.discardTitle')
                : t('inventory.detail.adjustTitle')}
            </h3>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-ink">
                  {lotAction.type === 'discard'
                    ? t('inventory.detail.quantity')
                    : t('inventory.detail.actualCount')}
                </span>
                <input
                  type="number"
                  min={lotAction.type === 'discard' ? 1 : 0}
                  value={actionQuantity}
                  onChange={(event) => setActionQuantity(event.target.value)}
                  className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-ink">
                  {t('inventory.detail.reason')}
                </span>
                {lotAction.type === 'discard' ? (
                  <select
                    value={actionReason}
                    onChange={(event) => setActionReason(event.target.value)}
                    className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
                  >
                    <option value="expired">
                      {t('inventory.detail.reasons.expired')}
                    </option>
                    <option value="damaged">
                      {t('inventory.detail.reasons.damaged')}
                    </option>
                    <option value="other">
                      {t('inventory.detail.reasons.other')}
                    </option>
                  </select>
                ) : (
                  <input
                    type="text"
                    value={actionReason}
                    onChange={(event) => setActionReason(event.target.value)}
                    className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
                  />
                )}
              </label>
              {(discardMutation.isError || adjustMutation.isError) && (
                <p role="alert" className="text-sm text-danger-text">
                  {t('inventory.detail.actionError')}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLotAction(null)}
                  className="inline-flex min-h-11 rounded-control border border-line-strong px-4 text-sm font-semibold text-ink"
                >
                  {t('common.dismiss')}
                </button>
                <button
                  type="button"
                  onClick={() => void submitLotAction()}
                  disabled={
                    discardMutation.isPending || adjustMutation.isPending
                  }
                  className="inline-flex min-h-11 rounded-control bg-accent px-4 text-sm font-semibold text-on-accent disabled:opacity-50"
                >
                  {t('inventory.detail.confirm')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showArchiveConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="archive-confirm-title"
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label={t('common.dismiss')}
            className="absolute inset-0 bg-neutral-900/40"
            onClick={() => setShowArchiveConfirm(false)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-card border border-line bg-surface p-4">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 size-5 shrink-0 text-danger"
                aria-hidden="true"
              />
              <div>
                <h3
                  id="archive-confirm-title"
                  className="text-base font-bold text-ink"
                >
                  {t('inventory.detail.archiveTitle')}
                </h3>
                <p className="mt-1 text-sm text-ink-secondary">
                  {t('inventory.detail.archiveDescription', {
                    name: item.name,
                  })}
                </p>
              </div>
            </div>
            {archiveMutation.isError && (
              <p role="alert" className="mt-3 text-sm text-danger-text">
                {t('inventory.detail.archiveError')}
              </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowArchiveConfirm(false)}
                className="inline-flex min-h-11 rounded-control border border-line-strong px-4 text-sm font-semibold text-ink"
              >
                {t('common.dismiss')}
              </button>
              <button
                type="button"
                onClick={() => void confirmArchive()}
                disabled={archiveMutation.isPending}
                className="inline-flex min-h-11 rounded-control bg-danger px-4 text-sm font-semibold text-on-accent disabled:opacity-50"
              >
                {t('inventory.detail.archiveConfirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
