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
import { getErrorMessageKey } from '@/lib/error-messages';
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
  const [confirmRevokeInvite, setConfirmRevokeInvite] =
    useState<HouseholdInvite | null>(null);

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
        setError(t(getErrorMessageKey(queryError, 'common.error')));
        setInvites([]);
      } else {
        setInvites(data ?? []);
      }
    } catch (err) {
      setError(t(getErrorMessageKey(err, 'common.error')));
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
        setError(
          t(
            getErrorMessageKey(
              rpcError,
              'household.invites.errors.genericRevoke',
            ),
          ),
        );
      } else {
        setConfirmRevokeInvite(null);
        await fetchInvites();
      }
    } catch (err) {
      setError(
        t(getErrorMessageKey(err, 'household.invites.errors.genericRevoke')),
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
    <div
      className={cn(
        'rounded-card border border-line bg-surface p-4 sm:p-5',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div>
          <h3 className="text-base font-semibold text-ink">
            {t('household.invites.title')}
          </h3>
          <p className="text-xs text-ink-secondary sm:text-sm">
            {t('household.invites.emptyDescription')}
          </p>
        </div>

        {onOpenCreateDialog && (
          <button
            type="button"
            onClick={onOpenCreateDialog}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control bg-accent px-3.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover active:bg-accent-active"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>{t('household.invites.createInvite')}</span>
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-control border border-danger-border bg-danger-soft p-3 text-sm text-danger-text"
        >
          <AlertCircle
            className="size-4 shrink-0 text-danger"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex min-h-24 items-center justify-center py-6 text-ink-muted">
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          <span className="ml-2 text-sm">{t('common.loading')}</span>
        </div>
      ) : invites.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-control border border-dashed border-line bg-surface-subtle/50 py-8 text-center">
          <Link2 className="mb-2 size-8 text-ink-muted" aria-hidden="true" />
          <p className="text-sm font-medium text-ink">
            {t('household.invites.empty')}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {invites.map((invite) => {
            const isRevoking = revokingId === invite.id;
            return (
              <li
                key={invite.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-pill bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-text">
                      {t(`household.roles.${invite.role}`)}
                    </span>

                    <span className="flex items-center gap-1 text-xs text-ink-secondary">
                      <Clock className="size-3.5" aria-hidden="true" />
                      <span>
                        {t('household.invites.expiresIn', {
                          time: formatExpiry(invite.expires_at),
                        })}
                      </span>
                    </span>
                  </div>

                  <p className="flex items-center gap-1 text-xs text-ink-muted">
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
                    className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-control border border-line px-3 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft active:bg-danger-soft/80 disabled:opacity-50"
                  >
                    {isRevoking ? (
                      <Loader2
                        className="size-3.5 animate-spin"
                        aria-hidden="true"
                      />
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

          <div className="relative z-10 w-full max-w-md space-y-4 rounded-card border border-line bg-surface p-5 shadow-fab">
            <h3
              id="revoke-dialog-title"
              className="text-base font-semibold text-ink"
            >
              {t('household.invites.revokeTitle')}
            </h3>
            <p className="text-sm text-ink-secondary">
              {t('household.invites.revokeDescription')}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmRevokeInvite(null)}
                disabled={Boolean(revokingId)}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle active:bg-line disabled:opacity-50"
              >
                {t('household.members.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleRevoke(confirmRevokeInvite.id)}
                disabled={Boolean(revokingId)}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control bg-danger px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-rose-800 active:bg-rose-900 disabled:opacity-50"
              >
                {revokingId ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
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
