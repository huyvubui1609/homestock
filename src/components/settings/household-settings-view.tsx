import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import {
  AlertTriangle,
  Download,
  Loader2,
  LogOut,
  Settings,
  Trash2,
  ArrowRightLeft,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/use-auth';
import { useHousehold } from '@/hooks/use-household';
import { useHouseholdSnapshot } from '@/hooks/use-household-snapshot';
import { useOfflineSync } from '@/hooks/use-offline-sync';
import {
  exportInventoryCsv,
  exportShoppingHistoryCsv,
  type CsvShoppingPurchase,
  type CsvShoppingTrip,
} from '@/lib/csv-export';
import { getErrorMessageKey } from '@/lib/error-messages';
import { supabase } from '@/lib/supabase';
import type { HouseholdMember } from '@/types/database';

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  householdId: string | null;
}

export function HouseholdSettingsView({
  isOpen,
  onClose,
  householdId,
}: SettingsDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { currentHousehold, refreshHouseholds } = useHousehold();
  const { pendingCount } = useOfflineSync();
  const snapshot = useHouseholdSnapshot(householdId);
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [selectedOwnerId, setSelectedOwnerId] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    | 'transfer'
    | 'leave'
    | 'delete-household'
    | 'delete-account'
    | 'sign-out'
    | null
  >(null);

  useEffect(() => {
    if (!isOpen || !householdId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busyAction) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, busyAction, onClose, householdId]);

  useEffect(() => {
    if (!isOpen || !householdId) {
      setMembers([]);
      return;
    }
    void supabase
      .from('household_members')
      .select('*')
      .eq('household_id', householdId)
      .then(({ data }) => setMembers(data ?? []));
  }, [isOpen, householdId]);

  if (!isOpen) return null;

  const isOwner = currentHousehold?.role === 'owner';
  const memberChoices = members.filter((member) => member.user_id !== user?.id);

  const runTransfer = async () => {
    if (!householdId || !selectedOwnerId) return;
    setBusyAction('transfer');
    setError(null);
    const { error: rpcError } = await supabase.rpc(
      'transfer_household_ownership',
      {
        p_household_id: householdId,
        p_new_owner_id: selectedOwnerId,
      },
    );
    setBusyAction(null);
    if (rpcError) {
      setError(t(getErrorMessageKey(rpcError, 'common.error')));
      return;
    }
    setConfirmAction(null);
    setSuccess(t('deletion.transferSuccess'));
    await refreshHouseholds();
  };

  const runLeave = async () => {
    if (!householdId || !user) return;
    setBusyAction('leave');
    setError(null);
    const { error: rpcError } = await supabase.rpc('remove_member', {
      p_household_id: householdId,
      p_target_user_id: user.id,
    });
    setBusyAction(null);
    if (rpcError) {
      setError(t(getErrorMessageKey(rpcError, 'common.error')));
      return;
    }
    setConfirmAction(null);
    setSuccess(t('deletion.leaveSuccess'));
    await refreshHouseholds();
  };

  const runDeleteHousehold = async () => {
    if (!householdId) return;
    setBusyAction('delete-household');
    setError(null);
    const { error: rpcError } = await supabase.rpc('delete_household', {
      p_household_id: householdId,
    });
    setBusyAction(null);
    if (rpcError) {
      setError(t(getErrorMessageKey(rpcError, 'common.error')));
      return;
    }
    setConfirmAction(null);
    setSuccess(t('deletion.householdDeleted'));
    await refreshHouseholds();
  };

  const handleShoppingExport = async () => {
    if (!householdId) return;
    setError(null);
    try {
      const [{ data: trips }, { data: lots }] = await Promise.all([
        supabase
          .from('purchases')
          .select('*')
          .eq('household_id', householdId)
          .order('purchased_at', { ascending: false }),
        supabase
          .from('stock_lots')
          .select('*')
          .eq('household_id', householdId)
          .not('purchase_id', 'is', null),
      ]);

      const shoppingTrips = (trips ?? []) as CsvShoppingTrip[];
      const lineItems = (lots ?? []).map((lot) => ({
        purchase_id: lot.purchase_id,
        item_id: lot.item_id,
        store_id: lot.store_id,
        quantity: lot.quantity,
        unit_price: lot.unit_price,
        purchased_at: lot.purchased_at,
      })) as CsvShoppingPurchase[];
      exportShoppingHistoryCsv(
        shoppingTrips,
        lineItems,
        snapshot.stores,
        snapshot.items,
      );
    } catch (caught) {
      setError(t(getErrorMessageKey(caught, 'export.shoppingError')));
    }
  };

  const runSignOut = async () => {
    setBusyAction('sign-out');
    setError(null);
    const { error: signOutError } = await signOut();
    setBusyAction(null);
    setConfirmAction(null);
    if (signOutError) {
      setError(t(getErrorMessageKey(signOutError, 'settings.signOutError')));
      return;
    }
    onClose();
    void navigate({ to: '/login' });
  };

  const runDeleteAccount = async () => {
    setBusyAction('delete-account');
    setError(null);
    try {
      const { data, error: functionError } =
        await supabase.functions.invoke('delete-account');
      if (functionError) {
        const context = functionError.context as Response | undefined;
        if (context) {
          const body = (await context.json()) as { code?: string } | undefined;
          setError(
            t(
              body?.code === 'OWNER_MUST_TRANSFER'
                ? 'deletion.ownerMustTransfer'
                : 'deletion.accountError',
            ),
          );
        } else {
          setError(t('deletion.accountError'));
        }
        return;
      }
      if (data?.success) {
        const { error: signOutError } = await signOut();
        if (signOutError) {
          setError(t('deletion.signOutAfterDeleteError'));
          return;
        }
        onClose();
      }
    } catch {
      setError(t('deletion.accountError'));
    } finally {
      setBusyAction(null);
      setConfirmAction(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
    >
      <button
        type="button"
        aria-label={t('common.dismiss')}
        className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
        onClick={() => !busyAction && onClose()}
      />
      <div className="relative z-10 max-h-[90dvh] w-full overflow-y-auto rounded-t-card border border-b-0 border-line bg-surface sm:max-w-lg sm:rounded-card sm:border-b">
        <div className="sticky top-0 z-10 flex min-h-14 items-center justify-between border-b border-line bg-surface px-4">
          <h2
            id="settings-title"
            className="flex items-center gap-2 text-lg font-bold text-ink"
          >
            <Settings className="size-5" aria-hidden="true" />
            {t('settings.title')}
          </h2>
          <button
            type="button"
            aria-label={t('common.dismiss')}
            onClick={onClose}
            disabled={Boolean(busyAction)}
            className="inline-flex size-11 items-center justify-center rounded-control text-ink-muted hover:bg-surface-subtle"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-6 p-4">
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-ink">{t('export.title')}</h3>
            <button
              type="button"
              onClick={() =>
                exportInventoryCsv(
                  snapshot.items,
                  snapshot.lots,
                  snapshot.categories,
                  snapshot.locations,
                )
              }
              className="inline-flex min-h-11 w-full items-center gap-3 rounded-control border border-line-strong bg-surface px-3 text-sm font-semibold text-ink hover:bg-surface-subtle"
            >
              <Download className="size-4" aria-hidden="true" />
              {t('export.inventory')}
            </button>
            <button
              type="button"
              onClick={() => void handleShoppingExport()}
              className="inline-flex min-h-11 w-full items-center gap-3 rounded-control border border-line-strong bg-surface px-3 text-sm font-semibold text-ink hover:bg-surface-subtle"
            >
              <Download className="size-4" aria-hidden="true" />
              {t('export.shoppingHistory')}
            </button>
          </section>

          {householdId && (
            <section className="space-y-3">
              <h3 className="text-sm font-bold text-ink">
                {t('settings.householdManagement')}
              </h3>

              {isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmAction('transfer')}
                    className="inline-flex min-h-11 w-full items-center gap-3 rounded-control border border-line-strong bg-surface px-3 text-sm font-semibold text-ink hover:bg-surface-subtle"
                  >
                    <ArrowRightLeft className="size-4" aria-hidden="true" />
                    {t('deletion.transferOwnership')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction('delete-household')}
                    className="inline-flex min-h-11 w-full items-center gap-3 rounded-control border border-danger-border bg-danger-soft px-3 text-sm font-semibold text-danger-text"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    {t('deletion.deleteHousehold')}
                  </button>
                </>
              )}

              {!isOwner && (
                <button
                  type="button"
                  onClick={() => setConfirmAction('leave')}
                  className="inline-flex min-h-11 w-full items-center gap-3 rounded-control border border-line-strong bg-surface px-3 text-sm font-semibold text-ink hover:bg-surface-subtle"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  {t('deletion.leaveHousehold')}
                </button>
              )}
            </section>
          )}

          <section className="space-y-3">
            <h3 className="text-sm font-bold text-ink">
              {t('settings.account')}
            </h3>
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => {
                if (pendingCount > 0) setConfirmAction('sign-out');
                else void runSignOut();
              }}
              className="inline-flex min-h-11 w-full items-center gap-3 rounded-control border border-line-strong bg-surface px-3 text-sm font-semibold text-ink hover:bg-surface-subtle disabled:opacity-50"
            >
              {busyAction === 'sign-out' ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="size-4" aria-hidden="true" />
              )}
              {t('settings.signOut')}
            </button>
            <button
              type="button"
              onClick={() => setConfirmAction('delete-account')}
              className="inline-flex min-h-11 w-full items-center gap-3 rounded-control border border-danger-border bg-danger-soft px-3 text-sm font-semibold text-danger-text"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {t('deletion.deleteAccount')}
            </button>
          </section>

          {error && (
            <p role="alert" className="text-sm text-danger-text">
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="text-sm text-success-text">
              {success}
            </p>
          )}
        </div>
      </div>

      {confirmAction && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <button
            type="button"
            aria-label={t('common.cancel')}
            className="absolute inset-0 bg-neutral-950/50"
            onClick={() => setConfirmAction(null)}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-sm rounded-card border border-line bg-surface p-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="size-5 shrink-0 text-danger-text"
                aria-hidden="true"
              />
              <div className="space-y-2">
                <h3 className="font-bold text-ink">
                  {t(`deletion.confirm.${confirmAction}.title`)}
                </h3>
                <p className="text-sm text-ink-secondary">
                  {t(`deletion.confirm.${confirmAction}.description`, {
                    count: pendingCount,
                  })}
                </p>
              </div>
            </div>

            {confirmAction === 'transfer' && (
              <label className="mt-4 block space-y-2 text-sm">
                <span className="font-medium text-ink">
                  {t('deletion.selectNewOwner')}
                </span>
                <select
                  value={selectedOwnerId}
                  onChange={(event) => setSelectedOwnerId(event.target.value)}
                  className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-ink"
                >
                  <option value="">--</option>
                  {memberChoices.map((member) => (
                    <option key={member.user_id} value={member.user_id}>
                      {member.nickname || member.user_id}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="min-h-11 rounded-control border border-line-strong px-4 text-sm font-semibold text-ink"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={
                  Boolean(busyAction) ||
                  (confirmAction === 'transfer' && !selectedOwnerId)
                }
                onClick={() => {
                  if (confirmAction === 'transfer') void runTransfer();
                  if (confirmAction === 'leave') void runLeave();
                  if (confirmAction === 'delete-household')
                    void runDeleteHousehold();
                  if (confirmAction === 'delete-account')
                    void runDeleteAccount();
                  if (confirmAction === 'sign-out') void runSignOut();
                }}
                className="min-h-11 rounded-control bg-danger px-4 text-sm font-semibold text-on-danger disabled:opacity-50"
              >
                {busyAction ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  t(`deletion.confirm.${confirmAction}.confirm`)
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
