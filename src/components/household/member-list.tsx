import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  Loader2,
  LogOut,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/use-auth';
import { useHousehold } from '@/hooks/use-household';
import { getErrorMessageKey } from '@/lib/error-messages';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type {
  HouseholdMember,
  HouseholdRole,
  InviteRole,
} from '@/types/database';
import { NativeDialog } from '@/components/native-dialog';

export interface MemberListProps {
  householdId?: string;
  className?: string;
}

interface MemberWithProfile extends HouseholdMember {
  displayName: string;
}

export function MemberList({ householdId, className }: MemberListProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { currentHousehold, currentHouseholdId, refreshHouseholds } =
    useHousehold();

  const activeHouseholdId = householdId ?? currentHouseholdId;
  const callerRole: HouseholdRole = currentHousehold?.role ?? 'viewer';
  const isOwner = callerRole === 'owner';
  const isAdmin = callerRole === 'admin';
  const currentUserId = user?.id;

  const [members, setMembers] = useState<MemberWithProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Role update dialog state
  const [roleModalMember, setRoleModalMember] =
    useState<MemberWithProfile | null>(null);
  const [selectedNewRole, setSelectedNewRole] = useState<InviteRole>('member');
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);

  // Remove / Leave dialog state
  const [removeModalMember, setRemoveModalMember] =
    useState<MemberWithProfile | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const fetchMembers = useCallback(async () => {
    if (!activeHouseholdId) {
      setMembers([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { data: membersData, error: membersErr } = await supabase
        .from('household_members')
        .select('*')
        .eq('household_id', activeHouseholdId)
        .order('joined_at', { ascending: true });

      if (membersErr) {
        setError(
          t(getErrorMessageKey(membersErr, 'household.members.errors.generic')),
        );
        setIsLoading(false);
        return;
      }

      if (!membersData || membersData.length === 0) {
        setMembers([]);
        setIsLoading(false);
        return;
      }

      const userIds = membersData.map((m) => m.user_id);
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, display_name')
        .in('id', userIds);

      const profileMap = new Map<string, string>();
      profilesData?.forEach((p) => {
        profileMap.set(p.id, p.display_name);
      });

      const joinedList: MemberWithProfile[] = membersData.map((m) => ({
        ...m,
        displayName:
          m.nickname ||
          profileMap.get(m.user_id) ||
          t('household.roles.member'),
      }));

      setMembers(joinedList);
    } catch (err) {
      setError(t(getErrorMessageKey(err, 'household.members.errors.generic')));
    } finally {
      setIsLoading(false);
    }
  }, [activeHouseholdId, t]);

  useEffect(() => {
    void fetchMembers();
  }, [fetchMembers]);

  // Check if caller can update the target's role per ADR 0033
  const canUpdateRole = (target: MemberWithProfile): boolean => {
    if (target.user_id === currentUserId) return false; // Cannot update own role
    if (target.role === 'owner') return false; // Owner cannot be changed via role update
    if (isOwner) return true; // Owner can manage admin, member, viewer
    if (isAdmin && (target.role === 'member' || target.role === 'viewer'))
      return true; // Admin can manage member & viewer
    return false;
  };

  // Check if caller can remove the target member per ADR 0033
  const canRemoveMember = (target: MemberWithProfile): boolean => {
    if (target.user_id === currentUserId) {
      // Self-removal (leaving): anyone except owner can leave
      return target.role !== 'owner';
    }
    if (target.role === 'owner') return false; // Nobody can remove the owner
    if (isOwner) return true; // Owner can remove admin, member, viewer
    if (isAdmin && (target.role === 'member' || target.role === 'viewer'))
      return true; // Admin can remove member, viewer
    return false;
  };

  const handleOpenRoleModal = (target: MemberWithProfile) => {
    setRoleModalMember(target);
    setSelectedNewRole(
      (target.role === 'owner' ? 'member' : target.role) as InviteRole,
    );
    setError(null);
    setActionSuccess(null);
  };

  const handleSaveRole = async () => {
    if (!roleModalMember || !activeHouseholdId) return;

    setIsUpdatingRole(true);
    setError(null);

    try {
      const { error: rpcError } = await supabase.rpc('update_member_role', {
        p_household_id: activeHouseholdId,
        p_target_user_id: roleModalMember.user_id,
        p_new_role: selectedNewRole,
      });

      if (rpcError) {
        setError(
          t(getErrorMessageKey(rpcError, 'household.members.errors.generic')),
        );
      } else {
        setActionSuccess(
          t('household.members.updateSuccess', {
            name: roleModalMember.displayName,
          }),
        );
        setRoleModalMember(null);
        await fetchMembers();
        await refreshHouseholds();
      }
    } catch (err) {
      setError(t(getErrorMessageKey(err, 'household.members.errors.generic')));
    } finally {
      setIsUpdatingRole(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!removeModalMember || !activeHouseholdId) return;

    const isSelf = removeModalMember.user_id === currentUserId;
    setIsRemoving(true);
    setError(null);

    try {
      const { error: rpcError } = await supabase.rpc('remove_member', {
        p_household_id: activeHouseholdId,
        p_target_user_id: removeModalMember.user_id,
      });

      if (rpcError) {
        setError(
          t(getErrorMessageKey(rpcError, 'household.members.errors.generic')),
        );
      } else {
        setActionSuccess(
          isSelf
            ? t('household.members.leaveSuccess')
            : t('household.members.removeSuccess', {
                name: removeModalMember.displayName,
              }),
        );
        setRemoveModalMember(null);
        await fetchMembers();
        await refreshHouseholds();
      }
    } catch (err) {
      setError(t(getErrorMessageKey(err, 'household.members.errors.generic')));
    } finally {
      setIsRemoving(false);
    }
  };

  const formatJoinDate = (isoDate: string) => {
    try {
      const date = new Date(isoDate);
      return date.toLocaleDateString('vi-VN', {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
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
      <div className="flex items-center justify-between pb-4">
        <div>
          <h3 className="text-base font-semibold text-ink">
            {t('household.members.title')}
          </h3>
          <p className="text-xs text-ink-secondary sm:text-sm">
            {t('household.members.count', { count: members.length })}
          </p>
        </div>
      </div>

      {actionSuccess && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-control border border-success-border bg-success-soft p-3 text-sm text-success-text"
        >
          <Check className="size-4 shrink-0 text-success" aria-hidden="true" />
          <span>{actionSuccess}</span>
        </div>
      )}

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
      ) : members.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-control border border-dashed border-line bg-surface-subtle/50 py-8 text-center">
          <User className="mb-2 size-8 text-ink-muted" aria-hidden="true" />
          <p className="text-sm font-medium text-ink">{t('common.empty')}</p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {members.map((member) => {
            const isSelf = member.user_id === currentUserId;
            const allowRoleChange = canUpdateRole(member);
            const allowRemove = canRemoveMember(member);

            return (
              <li
                key={member.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                {/* Member Info */}
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-pill bg-accent-soft text-sm font-semibold text-accent-text">
                    {member.displayName.charAt(0).toUpperCase()}
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {member.displayName}
                      </span>

                      {isSelf && (
                        <span className="text-xs font-medium text-accent">
                          {t('household.members.youBadge')}
                        </span>
                      )}

                      <span
                        className={cn(
                          'rounded-pill px-2 py-0.5 text-xs font-semibold',
                          member.role === 'owner'
                            ? 'border border-amber-300 bg-amber-100 text-amber-900'
                            : member.role === 'admin'
                              ? 'bg-accent-soft text-accent-text'
                              : 'border border-line bg-surface-subtle text-ink-secondary',
                        )}
                      >
                        {t(`household.roles.${member.role}`)}
                      </span>
                    </div>

                    <p className="flex items-center gap-1 text-xs text-ink-muted">
                      <Calendar className="size-3.5" aria-hidden="true" />
                      <span>
                        {t('household.members.joinedDate', {
                          date: formatJoinDate(member.joined_at),
                        })}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
                  {allowRoleChange && (
                    <button
                      type="button"
                      onClick={() => handleOpenRoleModal(member)}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-control border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle active:bg-line"
                    >
                      <Shield className="size-3.5" aria-hidden="true" />
                      <span>{t('household.members.changeRole')}</span>
                    </button>
                  )}

                  {allowRemove && (
                    <button
                      type="button"
                      onClick={() => setRemoveModalMember(member)}
                      className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-control border border-line px-3 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft active:bg-danger-soft/80"
                    >
                      {isSelf ? (
                        <>
                          <LogOut className="size-3.5" aria-hidden="true" />
                          <span>{t('household.members.leaveHousehold')}</span>
                        </>
                      ) : (
                        <>
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          <span>{t('household.members.removeMember')}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Role Update Modal */}
      {roleModalMember && (
        <NativeDialog
          open
          onOpenChange={(open) => {
            if (!open && !isUpdatingRole) setRoleModalMember(null);
          }}
          ariaLabelledby="change-role-title"
          closeOnEscape={!isUpdatingRole}
          closeOnBackdrop={!isUpdatingRole}
          className="z-50 flex items-center justify-center p-4"
        >
          <div className="relative z-10 w-full max-w-md space-y-4 rounded-card border border-line bg-surface p-5 shadow-fab">
            <h3
              id="change-role-title"
              className="text-base font-semibold text-ink"
            >
              {t('household.members.changeRoleTitle')}
            </h3>

            <p className="text-sm text-ink-secondary">
              {t('household.members.changeRoleDescription', {
                name: roleModalMember.displayName,
              })}
            </p>

            <div className="space-y-1.5">
              <label
                htmlFor="target-role-select"
                className="block text-sm font-medium text-ink"
              >
                {t('household.members.selectNewRole')}
              </label>
              <select
                id="target-role-select"
                value={selectedNewRole}
                onChange={(e) =>
                  setSelectedNewRole(e.target.value as InviteRole)
                }
                className="block w-full rounded-control border border-line bg-surface px-3 py-2.5 text-base text-ink transition-colors focus:border-accent focus:ring-accent"
              >
                <option value="member">
                  {t('household.roles.member')} —{' '}
                  {t('household.invites.roleDescriptions.member')}
                </option>
                <option value="viewer">
                  {t('household.roles.viewer')} —{' '}
                  {t('household.invites.roleDescriptions.viewer')}
                </option>
                {isOwner && (
                  <option value="admin">
                    {t('household.roles.admin')} —{' '}
                    {t('household.invites.roleDescriptions.admin')}
                  </option>
                )}
              </select>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRoleModalMember(null)}
                disabled={isUpdatingRole}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle active:bg-line disabled:opacity-50"
              >
                {t('household.members.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleSaveRole()}
                disabled={isUpdatingRole}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover active:bg-accent-active disabled:opacity-50"
              >
                {isUpdatingRole ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>{t('household.members.savingRole')}</span>
                  </>
                ) : (
                  <span>{t('household.members.saveRole')}</span>
                )}
              </button>
            </div>
          </div>
        </NativeDialog>
      )}

      {/* Remove Member / Leave Household Modal */}
      {removeModalMember && (
        <NativeDialog
          open
          onOpenChange={(open) => {
            if (!open && !isRemoving) setRemoveModalMember(null);
          }}
          role="alertdialog"
          ariaLabelledby="remove-member-title"
          closeOnEscape={!isRemoving}
          closeOnBackdrop={!isRemoving}
          className="z-50 flex items-center justify-center p-4"
        >
          <div className="relative z-10 w-full max-w-md space-y-4 rounded-card border border-line bg-surface p-5 shadow-fab">
            <h3
              id="remove-member-title"
              className="text-base font-semibold text-ink"
            >
              {removeModalMember.user_id === currentUserId
                ? t('household.members.leaveHouseholdTitle')
                : t('household.members.removeMemberTitle')}
            </h3>

            <p className="text-sm text-ink-secondary">
              {removeModalMember.user_id === currentUserId
                ? t('household.members.leaveHouseholdDescription', {
                    name: currentHousehold?.name ?? '',
                  })
                : t('household.members.removeMemberDescription', {
                    name: removeModalMember.displayName,
                  })}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRemoveModalMember(null)}
                disabled={isRemoving}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle active:bg-line disabled:opacity-50"
              >
                {t('household.members.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleRemoveMember()}
                disabled={isRemoving}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control bg-danger px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-rose-800 active:bg-rose-900 disabled:opacity-50"
              >
                {isRemoving ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>{t('household.members.removing')}</span>
                  </>
                ) : (
                  <span>
                    {removeModalMember.user_id === currentUserId
                      ? t('household.members.confirmLeave')
                      : t('household.members.confirmRemove')}
                  </span>
                )}
              </button>
            </div>
          </div>
        </NativeDialog>
      )}
    </div>
  );
}
