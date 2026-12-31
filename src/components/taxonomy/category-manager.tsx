import { useState } from 'react';
import {
  Archive,
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Loader2,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  CATEGORY_ICON_OPTIONS,
  IconPicker,
  TaxonomyIcon,
} from '@/components/taxonomy/taxonomy-icons';
import {
  useArchiveCategory,
  useCategories,
  useCreateCategory,
  useRestoreCategory,
  useUpdateCategory,
} from '@/hooks/use-taxonomy';
import { NativeDialog } from '@/components/native-dialog';
import { getErrorMessageKey } from '@/lib/error-messages';
import {
  buildCategoryTree,
  categoryFormSchema,
  type CategoryRow,
  type CategoryTreeNode,
} from '@/lib/taxonomy-validation';
import { cn } from '@/lib/utils';

export interface CategoryManagerProps {
  householdId: string;
  isAdminOrOwner?: boolean;
  className?: string;
}

interface CategoryModalState {
  mode: 'create_root' | 'create_child' | 'edit';
  category?: CategoryRow;
  parent?: CategoryTreeNode;
}

export function CategoryManager({
  householdId,
  isAdminOrOwner = false,
  className,
}: CategoryManagerProps) {
  const { t } = useTranslation();
  const [showArchived, setShowArchived] = useState(false);
  const [collapsedRoots, setCollapsedRoots] = useState<Record<string, boolean>>(
    {},
  );

  // Modal states
  const [modalState, setModalState] = useState<CategoryModalState | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('package');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Archive confirm modal state
  const [archiveTarget, setArchiveTarget] = useState<CategoryRow | null>(null);

  // Hooks
  const {
    data: categories = [],
    isLoading,
    error: queryError,
  } = useCategories(householdId, { includeArchived: showArchived });
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const archiveMutation = useArchiveCategory();
  const restoreMutation = useRestoreCategory();

  const isMutating =
    createMutation.isPending ||
    updateMutation.isPending ||
    archiveMutation.isPending ||
    restoreMutation.isPending;

  const categoryTree = buildCategoryTree(categories);

  const toggleCollapse = (id: string) => {
    setCollapsedRoots((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openCreateRootModal = () => {
    setName('');
    setIcon('package');
    setValidationError(null);
    setModalState({ mode: 'create_root' });
  };

  const openCreateChildModal = (parent: CategoryTreeNode) => {
    setName('');
    setIcon('package');
    setValidationError(null);
    setModalState({ mode: 'create_child', parent });
  };

  const openEditModal = (cat: CategoryRow) => {
    setName(cat.name);
    setIcon(cat.icon || 'package');
    setValidationError(null);
    setModalState({ mode: 'edit', category: cat });
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalState) return;

    const parseResult = categoryFormSchema.safeParse({
      name,
      icon,
      parent_id:
        modalState.mode === 'create_child'
          ? modalState.parent?.id
          : (modalState.category?.parent_id ?? null),
    });

    if (!parseResult.success) {
      const issue = parseResult.error.issues[0];
      setValidationError(t(issue.message));
      return;
    }

    setValidationError(null);

    try {
      if (modalState.mode === 'create_root') {
        await createMutation.mutateAsync({
          householdId,
          name: parseResult.data.name,
          icon: parseResult.data.icon,
          parent_id: null,
        });
      } else if (modalState.mode === 'create_child' && modalState.parent) {
        await createMutation.mutateAsync({
          householdId,
          name: parseResult.data.name,
          icon: parseResult.data.icon,
          parent_id: modalState.parent.id,
        });
      } else if (modalState.mode === 'edit' && modalState.category) {
        await updateMutation.mutateAsync({
          id: modalState.category.id,
          householdId,
          name: parseResult.data.name,
          icon: parseResult.data.icon,
        });
      }
      setModalState(null);
    } catch (err: unknown) {
      setValidationError(
        t(getErrorMessageKey(err, 'taxonomy.categories.errors.generic')),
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
      console.error('Failed to archive category', err);
    }
  };

  const handleRestore = async (cat: CategoryRow) => {
    try {
      await restoreMutation.mutateAsync({
        id: cat.id,
        householdId,
      });
    } catch (err: unknown) {
      console.error('Failed to restore category', err);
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
            {t('taxonomy.categories.title')}
          </h2>
          <p className="text-sm text-ink-secondary">
            {t('taxonomy.categories.subtitle')}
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
              ? t('taxonomy.categories.hideArchived')
              : t('taxonomy.categories.showArchived')}
          </button>

          {isAdminOrOwner && (
            <button
              type="button"
              onClick={openCreateRootModal}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-accent px-3.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover active:bg-accent-active"
            >
              <FolderPlus className="size-4" aria-hidden="true" />
              <span>{t('taxonomy.categories.addRoot')}</span>
            </button>
          )}
        </div>
      </div>

      {queryError && (
        <div className="rounded-control border border-danger-border bg-danger-soft p-3 text-sm text-danger">
          {t('taxonomy.categories.errors.generic')}
        </div>
      )}

      {/* Categories Tree */}
      {categoryTree.length === 0 ? (
        <div className="space-y-3 rounded-card border border-line bg-surface p-8 text-center">
          <Package
            className="mx-auto size-10 text-ink-muted"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold text-ink">
              {t('taxonomy.categories.emptyTitle')}
            </p>
            <p className="mx-auto max-w-sm text-sm text-ink-secondary">
              {t('taxonomy.categories.emptyDescription')}
            </p>
          </div>
          {isAdminOrOwner && (
            <button
              type="button"
              onClick={openCreateRootModal}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>{t('taxonomy.categories.addFirst')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {categoryTree.map((root) => {
            const isCollapsed = collapsedRoots[root.id] ?? false;
            const isRootArchived = !!root.archived_at;

            return (
              <div
                key={root.id}
                className={cn(
                  'rounded-card border bg-surface transition-colors',
                  isRootArchived
                    ? 'border-line/60 bg-surface-subtle opacity-75'
                    : 'border-line',
                )}
              >
                {/* Root Category Row */}
                <div className="flex items-center justify-between gap-3 p-3 sm:p-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleCollapse(root.id)}
                      aria-label={
                        isCollapsed
                          ? t('taxonomy.categories.expand')
                          : t('taxonomy.categories.collapse')
                      }
                      className="-ml-1 flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-canvas hover:text-ink sm:ml-0"
                    >
                      {isCollapsed ? (
                        <ChevronRight className="size-5" />
                      ) : (
                        <ChevronDown className="size-5" />
                      )}
                    </button>

                    <div className="flex size-9 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent">
                      <TaxonomyIcon iconName={root.icon} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-base font-semibold text-ink">
                          {root.name}
                        </span>
                        {isRootArchived && (
                          <span className="rounded-pill border border-line bg-canvas px-2 py-0.5 text-xs text-ink-muted">
                            {t('taxonomy.categories.archivedBadge')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-ink-muted">
                        {t('taxonomy.categories.subcategoriesCount', {
                          count: root.children.length,
                        })}
                      </p>
                    </div>
                  </div>

                  {isAdminOrOwner && (
                    <div className="flex shrink-0 items-center gap-1">
                      {!isRootArchived ? (
                        <>
                          <button
                            type="button"
                            onClick={() => openCreateChildModal(root)}
                            title={t('taxonomy.categories.addChild')}
                            className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-accent-soft hover:text-accent"
                          >
                            <Plus className="size-4" />
                            <span className="sr-only">
                              {t('taxonomy.categories.addChild')}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(root)}
                            title={t('taxonomy.categories.edit')}
                            className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-canvas hover:text-ink"
                          >
                            <Pencil className="size-4" />
                            <span className="sr-only">
                              {t('taxonomy.categories.edit')}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setArchiveTarget(root)}
                            title={t('taxonomy.categories.archive')}
                            className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="size-4" />
                            <span className="sr-only">
                              {t('taxonomy.categories.archive')}
                            </span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRestore(root)}
                          title={t('taxonomy.categories.restore')}
                          className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-accent transition-colors hover:bg-accent-soft"
                        >
                          <RotateCcw className="size-4" />
                          <span className="sr-only">
                            {t('taxonomy.categories.restore')}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Subcategories (Children) */}
                {!isCollapsed && root.children.length > 0 && (
                  <div className="divide-y divide-line/60 border-t border-line bg-canvas/40 pl-6 sm:pl-10">
                    {root.children.map((child) => {
                      const isChildArchived = !!child.archived_at;
                      return (
                        <div
                          key={child.id}
                          className={cn(
                            'flex items-center justify-between gap-2.5 p-2.5 sm:p-3',
                            isChildArchived && 'bg-surface-subtle opacity-70',
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex size-7 shrink-0 items-center justify-center rounded-control border border-line bg-surface text-ink-secondary">
                              <TaxonomyIcon
                                iconName={child.icon}
                                className="size-4"
                              />
                            </div>
                            <span className="truncate text-sm font-medium text-ink">
                              {child.name}
                            </span>
                            {isChildArchived && (
                              <span className="py-0.2 rounded-pill border border-line bg-canvas px-1.5 text-[11px] text-ink-muted">
                                {t('taxonomy.categories.archivedBadge')}
                              </span>
                            )}
                          </div>

                          {isAdminOrOwner && (
                            <div className="flex shrink-0 items-center gap-1">
                              {!isChildArchived ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(child)}
                                    title={t('taxonomy.categories.edit')}
                                    className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-canvas hover:text-ink"
                                  >
                                    <Pencil className="size-3.5" />
                                    <span className="sr-only">
                                      {t('taxonomy.categories.edit')}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setArchiveTarget(child)}
                                    title={t('taxonomy.categories.archive')}
                                    className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-danger-soft hover:text-danger"
                                  >
                                    <Trash2 className="size-3.5" />
                                    <span className="sr-only">
                                      {t('taxonomy.categories.archive')}
                                    </span>
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleRestore(child)}
                                  title={t('taxonomy.categories.restore')}
                                  className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-accent transition-colors hover:bg-accent-soft"
                                >
                                  <RotateCcw className="size-3.5" />
                                  <span className="sr-only">
                                    {t('taxonomy.categories.restore')}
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
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Category Dialog */}
      {modalState && (
        <NativeDialog
          open
          onOpenChange={(open) => {
            if (!open && !isMutating) setModalState(null);
          }}
          ariaLabelledby="category-modal-title"
          closeOnEscape={!isMutating}
          closeOnBackdrop={!isMutating}
          className="z-50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-card border border-line bg-surface p-5 shadow-fab sm:p-6">
            <div className="flex items-center justify-between">
              <h3
                id="category-modal-title"
                className="text-lg font-bold text-ink"
              >
                {modalState.mode === 'create_root' &&
                  t('taxonomy.categories.addRootTitle')}
                {modalState.mode === 'create_child' &&
                  t('taxonomy.categories.addChildTitle', {
                    parent: modalState.parent?.name,
                  })}
                {modalState.mode === 'edit' &&
                  t('taxonomy.categories.editTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setModalState(null)}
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
                  {t('taxonomy.categories.nameLabel')}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('taxonomy.categories.namePlaceholder')}
                  required
                  maxLength={100}
                  className="min-h-11 w-full rounded-control border border-line bg-canvas px-3.5 text-base text-ink transition-colors outline-none placeholder:text-ink-muted focus:border-accent focus:ring-1 focus:ring-accent"
                />
              </div>

              <IconPicker
                value={icon}
                onChange={setIcon}
                options={CATEGORY_ICON_OPTIONS}
                label={t('taxonomy.categories.iconLabel')}
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalState(null)}
                  disabled={isMutating}
                  className="min-h-11 cursor-pointer rounded-control border border-line bg-canvas px-4 text-sm font-medium text-ink-secondary hover:text-ink"
                >
                  {t('taxonomy.categories.cancel')}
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
                  <span>{t('taxonomy.categories.save')}</span>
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
          ariaLabelledby="category-archive-title"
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
                  id="category-archive-title"
                  className="text-base font-bold text-ink"
                >
                  {t('taxonomy.categories.archiveConfirmTitle')}
                </h3>
                <p className="text-sm text-ink-secondary">
                  {t('taxonomy.categories.archiveConfirmDescription', {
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
                {t('taxonomy.categories.cancel')}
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
                <span>{t('taxonomy.categories.confirmArchive')}</span>
              </button>
            </div>
          </div>
        </NativeDialog>
      )}
    </div>
  );
}
