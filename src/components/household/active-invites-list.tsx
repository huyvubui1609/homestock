import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Link2,
  Loader2,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useHousehold } from '@/hooks/use-household';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { HouseholdInvite, HouseholdRole } from '@/types/database';

export interface ActiveInvitesListProps {
  householdId?: string;
  onOpenCreateDialog?: () => void;
  className?: string;
}

export function ActiveInvitesList({
  householdId,
  onOpenCreateDialog,
  className,
}: ActiveInvitesListProps) {
  const { t } = useTranslation();
  const { currentHousehold, currentHouseholdId } = useHousehold();

  const activeHouseholdId = householdId ?? currentHouseholdId;
  const userRole: HouseholdRole = currentHousehold?.role ?? 'member';
  const isAdminOrOwner = userRole === 'owner' || userRole === 'admin';

  const [invites, setInvites] = useState<HouseholdInvite[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [confirmRevokeInvite, setConfirmRevokeInvite] = useState<HouseholdInvite | null>(null);

  const fetchInvites = useCallback(async () => {
    if (!activeHouseholdId || !isAdminOrOwner) {
      setInvites([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const now = new Date().toISOString();
      const { data, error: queryError } = await supabase
        .from('household_invites')
        .select('*')
        .eq('household_id', activeHouseholdId)
        .is('revoked_at', null)
        .gt('expires_at', now)
        .order('created_at', { ascending: false });

      if (queryError) {
        setError(queryError.message);
        setInvites([]);
      } else {
        setInvites(data ?? []);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('household.invites.errors.genericRevoke'),
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeHouseholdId, isAdminOrOwner, t]);

  useEffect(() => {
    void fetchInvites();
  }, [fetchInvites]);

  if (!isAdminOrOwner) {
    return null;
  }

  const handleRevoke = async (inviteId: string) => {
    setRevokingId(inviteId);
    setError(null);

    try {
      const { error: rpcError } = await supabase.rpc('revoke_invite', {
        p_invite_id: inviteId,
      });

      if (rpcError) {
        setError(rpcError.message ?? t('household.invites.errors.genericRevoke'));
      } else {
        setConfirmRevokeInvite(null);
        await fetchInvites();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('household.invites.errors.genericRevoke'),
      );
    } finally {
      setRevokingId(null);
    }
  };

  const formatExpiry = (isoDate: string) => {
    try {
      const date = new Date(isoDate);
      return date.toLocaleDateString('vi-VN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoDate;
    }
  };

  return (
    <div className={cn('rounded-card border-line bg-surface border p-4 sm:p-5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div>
          <h3 className="text-ink text-base font-semibold">
            {t('household.invites.title')}
          </h3>
          <p className="text-ink-secondary text-xs sm:text-sm">
            {t('household.invites.emptyDescription')}
          </p>
        </div>

        {onOpenCreateDialog && (
          <button
            type="button"
            onClick={onOpenCreateDialog}
            className="bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active rounded-control inline-flex min-h-11 items-center gap-2 px-3.5 text-sm font-semibold transition-colors cursor-pointer"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>{t('household.invites.createInvite')}</span>
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="bg-danger-soft text-danger-text border-danger-border rounded-control mb-4 flex items-center gap-2 border p-3 text-sm"
        >
          <AlertCircle className="size-4 shrink-0 text-danger" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex min-h-24 items-center justify-center py-6 text-ink-muted">
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          <span className="ml-2 text-sm">{t('common.loading')}</span>
        </div>
      ) : invites.length === 0 ? (
        <div className="border-line rounded-control bg-surface-subtle/50 flex flex-col items-center justify-center border border-dashed py-8 text-center">
          <Link2 className="size-8 text-ink-muted mb-2" aria-hidden="true" />
          <p className="text-ink text-sm font-medium">
            {t('household.invites.empty')}
          </p>
        </div>
      ) : (
        <ul className="divide-line divide-y" role="list">
          {invites.map((invite) => {
            const isRevoking = revokingId === invite.id;
            return (
              <li
                key={invite.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="bg-accent-soft text-accent-text rounded-pill px-2 py-0.5 text-xs font-semibold">
                      {t(`household.roles.${invite.role}`)}
                    </span>

                    <span className="text-ink-secondary text-xs flex items-center gap-1">
                      <Clock className="size-3.5" aria-hidden="true" />
                      <span>
                        {t('household.invites.expiresIn', {
                          time: formatExpiry(invite.expires_at),
                        })}
                      </span>
                    </span>
                  </div>

                  <p className="text-ink-muted text-xs flex items-center gap-1">
                    <Users className="size-3.5" aria-hidden="true" />
                    <span>
                      {invite.max_uses !== null
                        ? t('household.invites.usageProgress', {
                            used: invite.use_count,
                            max: invite.max_uses,
                          })
                        : t('household.invites.usageUnlimited', {
                            used: invite.use_count,
                          })}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setConfirmRevokeInvite(invite)}
                    disabled={isRevoking}
                    className="border-line text-danger hover:bg-danger-soft active:bg-danger-soft/80 rounded-control inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 border px-3 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isRevoking ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    )}
                    <span>{t('household.invites.revoke')}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Revoke confirmation modal */}
      {confirmRevokeInvite && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="revoke-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
            onClick={() => setConfirmRevokeInvite(null)}
            aria-hidden="true"
          />

          <div className="rounded-card border-line bg-surface shadow-fab relative z-10 w-full max-w-md border p-5 space-y-4">
            <h3 id="revoke-dialog-title" className="text-ink text-base font-semibold">
              {t('household.invites.revokeTitle')}
            </h3>
            <p className="text-ink-secondary text-sm">
              {t('household.invites.revokeDescription')}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmRevokeInvite(null)}
                disabled={Boolean(revokingId)}
                className="rounded-control border-line bg-surface text-ink hover:bg-surface-subtle active:bg-line inline-flex min-h-11 items-center justify-center border px-4 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                {t('household.members.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleRevoke(confirmRevokeInvite.id)}
                disabled={Boolean(revokingId)}
                className="bg-danger text-on-accent hover:bg-rose-800 active:bg-rose-900 rounded-control inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {revokingId ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>{t('household.invites.revoking')}</span>
                  </>
                ) : (
                  <span>{t('household.invites.revoke')}</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
