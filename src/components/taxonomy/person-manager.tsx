import { useEffect, useState } from 'react';
import {
  Archive,
  Baby,
  Cat,
  Check,
  Link2,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  useArchivePerson,
  useCreatePerson,
  usePersons,
  useRestorePerson,
  useUpdatePerson,
} from '@/hooks/use-taxonomy';
import { getErrorMessageKey } from '@/lib/error-messages';
import { NativeDialog } from '@/components/native-dialog';
import {
  PERSON_KIND_I18N_KEYS,
  PERSON_KINDS,
  PRESET_PERSON_COLORS,
  personFormSchema,
  type PersonRow,
} from '@/lib/taxonomy-validation';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { PersonKind } from '@/types/database';

export interface PersonManagerProps {
  householdId: string;
  isAdminOrOwner?: boolean;
  className?: string;
}

interface HouseholdMemberOption {
  userId: string;
  displayName: string;
}

export function PersonManager({
  householdId,
  isAdminOrOwner = false,
  className,
}: PersonManagerProps) {
  const { t } = useTranslation();
  const [showArchived, setShowArchived] = useState(false);

  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<PersonRow | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<PersonKind>('adult');
  const [color, setColor] = useState('#0d6b4f');
  const [linkedUserId, setLinkedUserId] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Archive confirm modal
  const [archiveTarget, setArchiveTarget] = useState<PersonRow | null>(null);

  // Available household members for linking
  const [members, setMembers] = useState<HouseholdMemberOption[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);

  // Hooks
  const {
    data: persons = [],
    isLoading,
    error: queryError,
  } = usePersons(householdId, { includeArchived: showArchived });
  const createMutation = useCreatePerson();
  const updateMutation = useUpdatePerson();
  const archiveMutation = useArchivePerson();
  const restoreMutation = useRestorePerson();

  const isMutating =
    createMutation.isPending ||
    updateMutation.isPending ||
    archiveMutation.isPending ||
    restoreMutation.isPending;

  // Fetch household members to allow linking to account
  useEffect(() => {
    let isMounted = true;

    async function loadMembers() {
      if (!householdId) return;
      setIsLoadingMembers(true);
      try {
        const { data: membersData, error: membersErr } = await supabase
          .from('household_members')
          .select('user_id, nickname')
          .eq('household_id', householdId);

        if (membersErr || !membersData) {
          if (isMounted) setIsLoadingMembers(false);
          return;
        }

        const userIds = membersData.map((m) => m.user_id);
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, display_name')
          .in('id', userIds);

        const profileMap = new Map<string, string>();
        profilesData?.forEach((p) => profileMap.set(p.id, p.display_name));

        const formatted: HouseholdMemberOption[] = membersData.map((m) => ({
          userId: m.user_id,
          displayName:
            m.nickname ||
            profileMap.get(m.user_id) ||
            t('household.roles.member'),
        }));

        if (isMounted) {
          setMembers(formatted);
          setIsLoadingMembers(false);
        }
      } catch (err) {
        console.error(
          'Error loading household members for person linking',
          err,
        );
        if (isMounted) setIsLoadingMembers(false);
      }
    }

    void loadMembers();

    return () => {
      isMounted = false;
    };
  }, [householdId, t]);

  const openCreateModal = () => {
    setName('');
    setKind('adult');
    setColor('#0d6b4f');
    setLinkedUserId('');
    setValidationError(null);
    setIsCreateOpen(true);
  };

  const openEditModal = (person: PersonRow) => {
    setName(person.name);
    setKind(person.kind);
    setColor(person.color);
    setLinkedUserId(person.linked_user_id || '');
    setValidationError(null);
    setEditingPerson(person);
  };

  const closeModal = () => {
    setIsCreateOpen(false);
    setEditingPerson(null);
    setValidationError(null);
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parseResult = personFormSchema.safeParse({
      name,
      kind,
      color,
      linked_user_id: linkedUserId ? linkedUserId : null,
    });

    if (!parseResult.success) {
      const issue = parseResult.error.issues[0];
      setValidationError(t(issue.message));
      return;
    }

    setValidationError(null);

    try {
      if (editingPerson) {
        await updateMutation.mutateAsync({
          id: editingPerson.id,
          householdId,
          name: parseResult.data.name,
          kind: parseResult.data.kind,
          color: parseResult.data.color,
          linked_user_id: parseResult.data.linked_user_id,
        });
      } else {
        await createMutation.mutateAsync({
          householdId,
          name: parseResult.data.name,
          kind: parseResult.data.kind,
          color: parseResult.data.color,
          linked_user_id: parseResult.data.linked_user_id,
        });
      }
      closeModal();
    } catch (err: unknown) {
      setValidationError(
        t(getErrorMessageKey(err, 'taxonomy.persons.errors.generic')),
      );
    }
  };

  const handleArchiveConfirm = async () => {
    if (!archiveTarget) return;

    try {
      await archiveMutation.mutateAsync({
        id: archiveTarget.id,
        householdId,
      });
      setArchiveTarget(null);
    } catch (err: unknown) {
      console.error('Failed to archive person', err);
    }
  };

  const handleRestore = async (p: PersonRow) => {
    try {
      await restoreMutation.mutateAsync({
        id: p.id,
        householdId,
      });
    } catch (err: unknown) {
      console.error('Failed to restore person', err);
    }
  };

  const getKindIcon = (k: PersonKind) => {
    switch (k) {
      case 'adult':
        return <User className="size-3.5" aria-hidden="true" />;
      case 'child':
        return <Users className="size-3.5" aria-hidden="true" />;
      case 'baby':
        return <Baby className="size-3.5" aria-hidden="true" />;
      case 'pet':
        return <Cat className="size-3.5" aria-hidden="true" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-48 items-center justify-center py-12 text-ink-muted">
        <Loader2 className="size-6 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  // Find linked members map
  const memberNameMap = new Map<string, string>();
  members.forEach((m) => memberNameMap.set(m.userId, m.displayName));

  return (
    <div className={cn('space-y-4', className)}>
      {/* Header Controls */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-ink">
            {t('taxonomy.persons.title')}
          </h2>
          <p className="text-sm text-ink-secondary">
            {t('taxonomy.persons.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={cn(
              'min-h-11 cursor-pointer rounded-control border px-3 text-xs font-medium transition-colors sm:text-sm',
              showArchived
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-line bg-surface text-ink-secondary hover:text-ink',
            )}
          >
            {showArchived
              ? t('taxonomy.persons.hideArchived')
              : t('taxonomy.persons.showArchived')}
          </button>

          {isAdminOrOwner && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-accent px-3.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover active:bg-accent-active"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>{t('taxonomy.persons.addPerson')}</span>
            </button>
          )}
        </div>
      </div>

      {queryError && (
        <div className="rounded-control border border-danger-border bg-danger-soft p-3 text-sm text-danger">
          {t('taxonomy.persons.errors.generic')}
        </div>
      )}

      {/* Persons List */}
      {persons.length === 0 ? (
        <div className="space-y-3 rounded-card border border-line bg-surface p-8 text-center">
          <UserCheck
            className="mx-auto size-10 text-ink-muted"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold text-ink">
              {t('taxonomy.persons.emptyTitle')}
            </p>
            <p className="mx-auto max-w-sm text-sm text-ink-secondary">
              {t('taxonomy.persons.emptyDescription')}
            </p>
          </div>
          {isAdminOrOwner && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>{t('taxonomy.persons.addFirst')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {persons.map((p) => {
            const isArchived = !!p.archived_at;
            const linkedMemberName = p.linked_user_id
              ? memberNameMap.get(p.linked_user_id)
              : null;

            return (
              <div
                key={p.id}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-card border bg-surface p-3 transition-colors sm:p-4',
                  isArchived
                    ? 'border-line/60 bg-surface-subtle opacity-75'
                    : 'border-line',
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  {/* Colored Avatar */}
                  <div
                    className="flex size-10 shrink-0 items-center justify-center rounded-full text-base font-bold text-white shadow-xs"
                    style={{ backgroundColor: p.color }}
                    aria-hidden="true"
                  >
                    {p.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-base font-semibold text-ink">
                        {p.name}
                      </p>
                      {isArchived && (
                        <span className="rounded-pill border border-line bg-canvas px-2 py-0.5 text-xs text-ink-muted">
                          {t('taxonomy.persons.archivedBadge')}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      {/* Kind Badge */}
                      <span className="inline-flex items-center gap-1 rounded-pill border border-line bg-canvas px-2 py-0.5 font-medium text-ink-secondary">
                        {getKindIcon(p.kind)}
                        <span>{t(PERSON_KIND_I18N_KEYS[p.kind])}</span>
                      </span>

                      {/* Linked Member Indicator */}
                      {linkedMemberName && (
                        <span className="inline-flex items-center gap-1 truncate font-medium text-accent">
                          <Link2
                            className="size-3 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{linkedMemberName}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {isAdminOrOwner && (
                  <div className="flex shrink-0 items-center gap-1">
                    {!isArchived ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          title={t('taxonomy.persons.edit')}
                          className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-canvas hover:text-ink"
                        >
                          <Pencil className="size-4" />
                          <span className="sr-only">
                            {t('taxonomy.persons.edit')}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setArchiveTarget(p)}
                          title={t('taxonomy.persons.archive')}
                          className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="size-4" />
                          <span className="sr-only">
                            {t('taxonomy.persons.archive')}
                          </span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRestore(p)}
                        title={t('taxonomy.persons.restore')}
                        className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-accent transition-colors hover:bg-accent-soft"
                      >
                        <RotateCcw className="size-4" />
                        <span className="sr-only">
                          {t('taxonomy.persons.restore')}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Person Dialog */}
      {(isCreateOpen || editingPerson) && (
        <NativeDialog
          open
          onOpenChange={(open) => {
            if (!open && !isMutating) closeModal();
          }}
          ariaLabelledby="person-modal-title"
          closeOnEscape={!isMutating}
          closeOnBackdrop={!isMutating}
          className="z-50 flex items-center justify-center p-4"
        >
          <div className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-card border border-line bg-surface p-5 shadow-fab sm:p-6">
            <div className="flex items-center justify-between">
              <h3
                id="person-modal-title"
                className="text-lg font-bold text-ink"
              >
                {editingPerson
                  ? t('taxonomy.persons.editTitle')
                  : t('taxonomy.persons.addTitle')}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                disabled={isMutating}
                className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-ink-secondary hover:text-ink"
              >
                <X className="size-5" />
                <span className="sr-only">{t('common.dismiss')}</span>
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-4">
              {validationError && (
                <div className="rounded-control border border-danger-border bg-danger-soft p-3 text-sm text-danger">
                  {validationError}
                </div>
              )}

              {/* Name */}
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-ink">
                  {t('taxonomy.persons.nameLabel')}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('taxonomy.persons.namePlaceholder')}
                  required
                  maxLength={100}
                  className="min-h-11 w-full rounded-control border border-line bg-canvas px-3.5 text-base text-ink transition-colors outline-none placeholder:text-ink-muted focus:border-accent focus:ring-1 focus:ring-accent"
                />
              </div>

              {/* Kind */}
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-ink">
                  {t('taxonomy.persons.kindLabel')}
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PERSON_KINDS.map((k) => {
                    const isSelected = kind === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setKind(k)}
                        className={cn(
                          'flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-control border px-2.5 text-sm font-medium transition-colors',
                          isSelected
                            ? 'border-accent bg-accent-soft font-semibold text-accent ring-1 ring-accent'
                            : 'border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink',
                        )}
                      >
                        {getKindIcon(k)}
                        <span>{t(PERSON_KIND_I18N_KEYS[k])}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Picker */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-ink">
                    {t('taxonomy.persons.colorLabel')}
                  </label>
                  <div
                    className="size-5 rounded-full border border-line shadow-2xs"
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                </div>
                <div
                  role="radiogroup"
                  aria-label={t('taxonomy.persons.colorLabel')}
                  className="grid grid-cols-4 gap-2 rounded-control border border-line bg-canvas p-1.5 sm:grid-cols-8"
                >
                  {PRESET_PERSON_COLORS.map((c) => {
                    const isSelected =
                      color.toLowerCase() === c.hex.toLowerCase();
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        title={t(c.labelKey)}
                        onClick={() => setColor(c.hex)}
                        className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control transition-transform hover:scale-105"
                      >
                        <span
                          className={cn(
                            'flex size-7 items-center justify-center rounded-full border shadow-xs',
                            isSelected
                              ? 'border-white text-white ring-2 ring-accent ring-offset-2'
                              : 'border-black/10',
                          )}
                          style={{ backgroundColor: c.hex }}
                        >
                          {isSelected && <Check className="size-4 stroke-3" />}
                        </span>
                        <span className="sr-only">{t(c.labelKey)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Linked Household Member (optional) */}
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-ink">
                  {t('taxonomy.persons.linkedMemberLabel')}
                </label>
                <select
                  value={linkedUserId}
                  disabled={isLoadingMembers}
                  onChange={(e) => setLinkedUserId(e.target.value)}
                  className="min-h-11 w-full cursor-pointer rounded-control border border-line bg-canvas px-3.5 text-base text-ink transition-colors outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                >
                  <option value="">
                    {t('taxonomy.persons.noLinkedMember')}
                  </option>
                  {members.map((m) => {
                    // Check if member is already linked to someone else
                    const isLinkedToOther = persons.some(
                      (p) =>
                        p.linked_user_id === m.userId &&
                        p.id !== editingPerson?.id &&
                        !p.archived_at,
                    );

                    return (
                      <option
                        key={m.userId}
                        value={m.userId}
                        disabled={isLinkedToOther}
                      >
                        {m.displayName}
                        {isLinkedToOther
                          ? ` (${t('taxonomy.persons.alreadyLinked')})`
                          : ''}
                      </option>
                    );
                  })}
                </select>
                <p className="text-xs text-ink-muted">
                  {t('taxonomy.persons.linkedMemberHint')}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isMutating}
                  className="min-h-11 cursor-pointer rounded-control border border-line bg-canvas px-4 text-sm font-medium text-ink-secondary hover:text-ink"
                >
                  {t('taxonomy.persons.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isMutating || !name.trim()}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover active:bg-accent-active disabled:opacity-50"
                >
                  {isMutating && (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <span>{t('taxonomy.persons.save')}</span>
                </button>
              </div>
            </form>
          </div>
        </NativeDialog>
      )}

      {/* Archive Confirmation Dialog */}
      {archiveTarget && (
        <NativeDialog
          open
          onOpenChange={(open) => {
            if (!open && !isMutating) setArchiveTarget(null);
          }}
          role="alertdialog"
          ariaLabelledby="person-archive-title"
          closeOnEscape={!isMutating}
          closeOnBackdrop={!isMutating}
          className="z-50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm space-y-4 rounded-card border border-line bg-surface p-5 shadow-fab sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-pill bg-danger-soft text-danger">
                <Archive className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3
                  id="person-archive-title"
                  className="text-base font-bold text-ink"
                >
                  {t('taxonomy.persons.archiveConfirmTitle')}
                </h3>
                <p className="text-sm text-ink-secondary">
                  {t('taxonomy.persons.archiveConfirmDescription', {
                    name: archiveTarget.name,
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setArchiveTarget(null)}
                disabled={isMutating}
                className="min-h-11 cursor-pointer rounded-control border border-line bg-canvas px-4 text-sm font-medium text-ink-secondary hover:text-ink"
              >
                {t('taxonomy.persons.cancel')}
              </button>
              <button
                type="button"
                onClick={handleArchiveConfirm}
                disabled={isMutating}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control bg-danger px-4 text-sm font-semibold text-on-accent hover:bg-danger/90 disabled:opacity-50"
              >
                {isMutating && (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                )}
                <span>{t('taxonomy.persons.confirmArchive')}</span>
              </button>
            </div>
          </div>
        </NativeDialog>
      )}
    </div>
  );
}
