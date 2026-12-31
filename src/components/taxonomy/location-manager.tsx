import { useState } from 'react';
import {
  Archive,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  IconPicker,
  LOCATION_ICON_OPTIONS,
  TaxonomyIcon,
} from '@/components/taxonomy/taxonomy-icons';
import {
  useArchiveLocation,
  useCreateLocation,
  useLocations,
  useRestoreLocation,
  useUpdateLocation,
} from '@/hooks/use-taxonomy';
import { getErrorMessageKey } from '@/lib/error-messages';
import { NativeDialog } from '@/components/native-dialog';
import {
  locationFormSchema,
  type LocationRow,
} from '@/lib/taxonomy-validation';
import { cn } from '@/lib/utils';

export interface LocationManagerProps {
  householdId: string;
  isAdminOrOwner?: boolean;
  className?: string;
}

export function LocationManager({
  householdId,
  isAdminOrOwner = false,
  className,
}: LocationManagerProps) {
  const { t } = useTranslation();
  const [showArchived, setShowArchived] = useState(false);

  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<LocationRow | null>(
    null,
  );
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('map-pin');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Archive confirm modal
  const [archiveTarget, setArchiveTarget] = useState<LocationRow | null>(null);

  // Hooks
  const {
    data: locations = [],
    isLoading,
    error: queryError,
  } = useLocations(householdId, { includeArchived: showArchived });
  const createMutation = useCreateLocation();
  const updateMutation = useUpdateLocation();
  const archiveMutation = useArchiveLocation();
  const restoreMutation = useRestoreLocation();

  const isMutating =
    createMutation.isPending ||
    updateMutation.isPending ||
    archiveMutation.isPending ||
    restoreMutation.isPending;

  const openCreateModal = () => {
    setName('');
    setIcon('map-pin');
    setValidationError(null);
    setIsCreateOpen(true);
  };

  const openEditModal = (loc: LocationRow) => {
    setName(loc.name);
    setIcon(loc.icon || 'map-pin');
    setValidationError(null);
    setEditingLocation(loc);
  };

  const closeModal = () => {
    setIsCreateOpen(false);
    setEditingLocation(null);
    setValidationError(null);
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parseResult = locationFormSchema.safeParse({ name, icon });
    if (!parseResult.success) {
      const issue = parseResult.error.issues[0];
      setValidationError(t(issue.message));
      return;
    }

    setValidationError(null);

    try {
      if (editingLocation) {
        await updateMutation.mutateAsync({
          id: editingLocation.id,
          householdId,
          name: parseResult.data.name,
          icon: parseResult.data.icon,
        });
      } else {
        await createMutation.mutateAsync({
          householdId,
          name: parseResult.data.name,
          icon: parseResult.data.icon,
        });
      }
      closeModal();
    } catch (err: unknown) {
      setValidationError(
        t(getErrorMessageKey(err, 'taxonomy.locations.errors.generic')),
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
      console.error('Failed to archive location', err);
    }
  };

  const handleRestore = async (loc: LocationRow) => {
    try {
      await restoreMutation.mutateAsync({
        id: loc.id,
        householdId,
      });
    } catch (err: unknown) {
      console.error('Failed to restore location', err);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-48 items-center justify-center py-12 text-ink-muted">
        <Loader2 className="size-6 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Header Controls */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-ink">
            {t('taxonomy.locations.title')}
          </h2>
          <p className="text-sm text-ink-secondary">
            {t('taxonomy.locations.subtitle')}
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
              ? t('taxonomy.locations.hideArchived')
              : t('taxonomy.locations.showArchived')}
          </button>

          {isAdminOrOwner && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-accent px-3.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover active:bg-accent-active"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>{t('taxonomy.locations.addLocation')}</span>
            </button>
          )}
        </div>
      </div>

      {queryError && (
        <div className="rounded-control border border-danger-border bg-danger-soft p-3 text-sm text-danger">
          {t('taxonomy.locations.errors.generic')}
        </div>
      )}

      {/* Locations List */}
      {locations.length === 0 ? (
        <div className="space-y-3 rounded-card border border-line bg-surface p-8 text-center">
          <MapPin
            className="mx-auto size-10 text-ink-muted"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold text-ink">
              {t('taxonomy.locations.emptyTitle')}
            </p>
            <p className="mx-auto max-w-sm text-sm text-ink-secondary">
              {t('taxonomy.locations.emptyDescription')}
            </p>
          </div>
          {isAdminOrOwner && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>{t('taxonomy.locations.addFirst')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {locations.map((loc) => {
            const isArchived = !!loc.archived_at;

            return (
              <div
                key={loc.id}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-card border bg-surface p-3 transition-colors sm:p-4',
                  isArchived
                    ? 'border-line/60 bg-surface-subtle opacity-75'
                    : 'border-line',
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent">
                    <TaxonomyIcon iconName={loc.icon} fallback="map-pin" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-ink">
                      {loc.name}
                    </p>
                    {isArchived && (
                      <span className="rounded-pill border border-line bg-canvas px-2 py-0.5 text-xs text-ink-muted">
                        {t('taxonomy.locations.archivedBadge')}
                      </span>
                    )}
                  </div>
                </div>

                {isAdminOrOwner && (
                  <div className="flex shrink-0 items-center gap-1">
                    {!isArchived ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(loc)}
                          title={t('taxonomy.locations.edit')}
                          className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-canvas hover:text-ink"
                        >
                          <Pencil className="size-4" />
                          <span className="sr-only">
                            {t('taxonomy.locations.edit')}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setArchiveTarget(loc)}
                          title={t('taxonomy.locations.archive')}
                          className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="size-4" />
                          <span className="sr-only">
                            {t('taxonomy.locations.archive')}
                          </span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRestore(loc)}
                        title={t('taxonomy.locations.restore')}
                        className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-accent transition-colors hover:bg-accent-soft"
                      >
                        <RotateCcw className="size-4" />
                        <span className="sr-only">
                          {t('taxonomy.locations.restore')}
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

      {/* Add / Edit Location Dialog */}
      {(isCreateOpen || editingLocation) && (
        <NativeDialog
          open
          onOpenChange={(open) => {
            if (!open && !isMutating) closeModal();
          }}
          ariaLabelledby="location-modal-title"
          closeOnEscape={!isMutating}
          closeOnBackdrop={!isMutating}
          className="z-50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-card border border-line bg-surface p-5 shadow-fab sm:p-6">
            <div className="flex items-center justify-between">
              <h3
                id="location-modal-title"
                className="text-lg font-bold text-ink"
              >
                {editingLocation
                  ? t('taxonomy.locations.editTitle')
                  : t('taxonomy.locations.addTitle')}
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

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-ink">
                  {t('taxonomy.locations.nameLabel')}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('taxonomy.locations.namePlaceholder')}
                  required
                  maxLength={100}
                  className="min-h-11 w-full rounded-control border border-line bg-canvas px-3.5 text-base text-ink transition-colors outline-none placeholder:text-ink-muted focus:border-accent focus:ring-1 focus:ring-accent"
                />
              </div>

              <IconPicker
                value={icon}
                onChange={setIcon}
                options={LOCATION_ICON_OPTIONS}
                label={t('taxonomy.locations.iconLabel')}
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isMutating}
                  className="min-h-11 cursor-pointer rounded-control border border-line bg-canvas px-4 text-sm font-medium text-ink-secondary hover:text-ink"
                >
                  {t('taxonomy.locations.cancel')}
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
                  <span>{t('taxonomy.locations.save')}</span>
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
          ariaLabelledby="location-archive-title"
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
                  id="location-archive-title"
                  className="text-base font-bold text-ink"
                >
                  {t('taxonomy.locations.archiveConfirmTitle')}
                </h3>
                <p className="text-sm text-ink-secondary">
                  {t('taxonomy.locations.archiveConfirmDescription', {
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
                {t('taxonomy.locations.cancel')}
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
                <span>{t('taxonomy.locations.confirmArchive')}</span>
              </button>
            </div>
          </div>
        </NativeDialog>
      )}
    </div>
  );
}
