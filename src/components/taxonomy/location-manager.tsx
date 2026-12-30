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
  const [editingLocation, setEditingLocation] = useState<LocationRow | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('map-pin');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Archive confirm modal
  const [archiveTarget, setArchiveTarget] = useState<LocationRow | null>(null);

  // Hooks
  const { data: locations = [], isLoading, error: queryError } = useLocations(
    householdId,
    { includeArchived: showArchived },
  );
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
      const message =
        err instanceof Error
          ? err.message
          : t('taxonomy.locations.errors.generic');
      setValidationError(message);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink tracking-tight">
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
              'rounded-control border min-h-11 px-3 text-xs sm:text-sm font-medium transition-colors cursor-pointer',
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
              className="bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active rounded-control inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>{t('taxonomy.locations.addLocation')}</span>
            </button>
          )}
        </div>
      </div>

      {queryError && (
        <div className="p-3 text-sm text-danger bg-danger-soft border border-danger-border rounded-control">
          {t('taxonomy.locations.errors.generic')}
        </div>
      )}

      {/* Locations List */}
      {locations.length === 0 ? (
        <div className="p-8 text-center bg-surface border border-line rounded-card space-y-3">
          <MapPin className="size-10 mx-auto text-ink-muted" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-ink">
              {t('taxonomy.locations.emptyTitle')}
            </p>
            <p className="text-sm text-ink-secondary max-w-sm mx-auto">
              {t('taxonomy.locations.emptyDescription')}
            </p>
          </div>
          {isAdminOrOwner && (
            <button
              type="button"
              onClick={openCreateModal}
              className="bg-accent text-on-accent hover:bg-accent-hover rounded-control inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>{t('taxonomy.locations.addFirst')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {locations.map((loc) => {
            const isArchived = !!loc.archived_at;

            return (
              <div
                key={loc.id}
                className={cn(
                  'p-3 sm:p-4 rounded-card border bg-surface flex items-center justify-between gap-3 transition-colors',
                  isArchived
                    ? 'border-line/60 bg-surface-subtle opacity-75'
                    : 'border-line',
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-9 rounded-control bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <TaxonomyIcon iconName={loc.icon} fallback="map-pin" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-ink text-base truncate">
                      {loc.name}
                    </p>
                    {isArchived && (
                      <span className="text-xs px-2 py-0.5 rounded-pill bg-canvas border border-line text-ink-muted">
                        {t('taxonomy.locations.archivedBadge')}
                      </span>
                    )}
                  </div>
                </div>

                {isAdminOrOwner && (
                  <div className="flex items-center gap-1 shrink-0">
                    {!isArchived ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(loc)}
                          title={t('taxonomy.locations.edit')}
                          className="min-h-11 min-w-11 flex items-center justify-center rounded-control text-ink-secondary hover:text-ink hover:bg-canvas transition-colors cursor-pointer"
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
                          className="min-h-11 min-w-11 flex items-center justify-center rounded-control text-ink-secondary hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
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
                        className="min-h-11 min-w-11 flex items-center justify-center rounded-control text-accent hover:bg-accent-soft transition-colors cursor-pointer"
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
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-xs animate-in fade-in"
        >
          <div className="bg-surface border border-line rounded-card shadow-fab w-full max-w-md p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-ink">
                {editingLocation
                  ? t('taxonomy.locations.editTitle')
                  : t('taxonomy.locations.addTitle')}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                disabled={isMutating}
                className="min-h-11 min-w-11 flex items-center justify-center rounded-control text-ink-secondary hover:text-ink cursor-pointer"
              >
                <X className="size-5" />
                <span className="sr-only">{t('common.dismiss')}</span>
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-4">
              {validationError && (
                <div className="p-3 text-sm text-danger bg-danger-soft border border-danger-border rounded-control">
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
                  className="w-full min-h-11 px-3.5 bg-canvas border border-line rounded-control text-base text-ink placeholder:text-ink-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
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
                  className="min-h-11 px-4 text-sm font-medium text-ink-secondary hover:text-ink bg-canvas border border-line rounded-control cursor-pointer"
                >
                  {t('taxonomy.locations.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isMutating || !name.trim()}
                  className="min-h-11 px-4 text-sm font-semibold text-on-accent bg-accent hover:bg-accent-hover active:bg-accent-active disabled:opacity-50 rounded-control flex items-center gap-2 cursor-pointer"
                >
                  {isMutating && (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>{t('taxonomy.locations.save')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Archive Confirmation Dialog */}
      {archiveTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-xs animate-in fade-in"
        >
          <div className="bg-surface border border-line rounded-card shadow-fab w-full max-w-sm p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="size-10 rounded-pill bg-danger-soft text-danger flex items-center justify-center shrink-0">
                <Archive className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-ink">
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
                className="min-h-11 px-4 text-sm font-medium text-ink-secondary hover:text-ink bg-canvas border border-line rounded-control cursor-pointer"
              >
                {t('taxonomy.locations.cancel')}
              </button>
              <button
                type="button"
                onClick={handleArchiveConfirm}
                disabled={isMutating}
                className="min-h-11 px-4 text-sm font-semibold text-on-accent bg-danger hover:bg-danger/90 disabled:opacity-50 rounded-control flex items-center gap-2 cursor-pointer"
              >
                {isMutating && (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                )}
                <span>{t('taxonomy.locations.confirmArchive')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
