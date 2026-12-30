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
  const [collapsedRoots, setCollapsedRoots] = useState<Record<string, boolean>>({});

  // Modal states
  const [modalState, setModalState] = useState<CategoryModalState | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('package');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Archive confirm modal state
  const [archiveTarget, setArchiveTarget] = useState<CategoryRow | null>(null);

  // Hooks
  const { data: categories = [], isLoading, error: queryError } = useCategories(
    householdId,
    { includeArchived: showArchived },
  );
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
          : modalState.category?.parent_id ?? null,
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
      const message =
        err instanceof Error
          ? err.message
          : t('taxonomy.categories.errors.generic');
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink tracking-tight">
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
              'rounded-control border min-h-11 px-3 text-xs sm:text-sm font-medium transition-colors cursor-pointer',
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
              className="bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active rounded-control inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              <FolderPlus className="size-4" aria-hidden="true" />
              <span>{t('taxonomy.categories.addRoot')}</span>
            </button>
          )}
        </div>
      </div>

      {queryError && (
        <div className="p-3 text-sm text-danger bg-danger-soft border border-danger-border rounded-control">
          {t('taxonomy.categories.errors.generic')}
        </div>
      )}

      {/* Categories Tree */}
      {categoryTree.length === 0 ? (
        <div className="p-8 text-center bg-surface border border-line rounded-card space-y-3">
          <Package className="size-10 mx-auto text-ink-muted" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-ink">
              {t('taxonomy.categories.emptyTitle')}
            </p>
            <p className="text-sm text-ink-secondary max-w-sm mx-auto">
              {t('taxonomy.categories.emptyDescription')}
            </p>
          </div>
          {isAdminOrOwner && (
            <button
              type="button"
              onClick={openCreateRootModal}
              className="bg-accent text-on-accent hover:bg-accent-hover rounded-control inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm font-semibold transition-colors cursor-pointer"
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
                  'border rounded-card bg-surface transition-colors',
                  isRootArchived
                    ? 'border-line/60 bg-surface-subtle opacity-75'
                    : 'border-line',
                )}
              >
                {/* Root Category Row */}
                <div className="p-3 sm:p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleCollapse(root.id)}
                      aria-label={
                        isCollapsed
                          ? t('taxonomy.categories.expand')
                          : t('taxonomy.categories.collapse')
                      }
                      className="min-h-11 min-w-11 -ml-1 sm:ml-0 flex items-center justify-center rounded-control text-ink-secondary hover:text-ink hover:bg-canvas transition-colors cursor-pointer"
                    >
                      {isCollapsed ? (
                        <ChevronRight className="size-5" />
                      ) : (
                        <ChevronDown className="size-5" />
                      )}
                    </button>

                    <div className="size-9 rounded-control bg-accent-soft text-accent flex items-center justify-center shrink-0">
                      <TaxonomyIcon iconName={root.icon} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-ink text-base truncate">
                          {root.name}
                        </span>
                        {isRootArchived && (
                          <span className="text-xs px-2 py-0.5 rounded-pill bg-canvas border border-line text-ink-muted">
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
                    <div className="flex items-center gap-1 shrink-0">
                      {!isRootArchived ? (
                        <>
                          <button
                            type="button"
                            onClick={() => openCreateChildModal(root)}
                            title={t('taxonomy.categories.addChild')}
                            className="min-h-11 min-w-11 flex items-center justify-center rounded-control text-ink-secondary hover:text-accent hover:bg-accent-soft transition-colors cursor-pointer"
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
                            className="min-h-11 min-w-11 flex items-center justify-center rounded-control text-ink-secondary hover:text-ink hover:bg-canvas transition-colors cursor-pointer"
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
                            className="min-h-11 min-w-11 flex items-center justify-center rounded-control text-ink-secondary hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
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
                          className="min-h-11 min-w-11 flex items-center justify-center rounded-control text-accent hover:bg-accent-soft transition-colors cursor-pointer"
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
                  <div className="border-t border-line divide-y divide-line/60 bg-canvas/40 pl-6 sm:pl-10">
                    {root.children.map((child) => {
                      const isChildArchived = !!child.archived_at;
                      return (
                        <div
                          key={child.id}
                          className={cn(
                            'p-2.5 sm:p-3 flex items-center justify-between gap-2.5',
                            isChildArchived && 'opacity-70 bg-surface-subtle',
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="size-7 rounded-control bg-surface border border-line text-ink-secondary flex items-center justify-center shrink-0">
                              <TaxonomyIcon iconName={child.icon} className="size-4" />
                            </div>
                            <span className="text-sm font-medium text-ink truncate">
                              {child.name}
                            </span>
                            {isChildArchived && (
                              <span className="text-[11px] px-1.5 py-0.2 rounded-pill bg-canvas border border-line text-ink-muted">
                                {t('taxonomy.categories.archivedBadge')}
                              </span>
                            )}
                          </div>

                          {isAdminOrOwner && (
                            <div className="flex items-center gap-1 shrink-0">
                              {!isChildArchived ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(child)}
                                    title={t('taxonomy.categories.edit')}
                                    className="min-h-11 min-w-11 flex items-center justify-center rounded-control text-ink-secondary hover:text-ink hover:bg-canvas transition-colors cursor-pointer"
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
                                    className="min-h-11 min-w-11 flex items-center justify-center rounded-control text-ink-secondary hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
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
                                  className="min-h-11 min-w-11 flex items-center justify-center rounded-control text-accent hover:bg-accent-soft transition-colors cursor-pointer"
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
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-xs animate-in fade-in"
        >
          <div className="bg-surface border border-line rounded-card shadow-fab w-full max-w-md p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-ink">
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
                  {t('taxonomy.categories.nameLabel')}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('taxonomy.categories.namePlaceholder')}
                  required
                  maxLength={100}
                  className="w-full min-h-11 px-3.5 bg-canvas border border-line rounded-control text-base text-ink placeholder:text-ink-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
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
                  className="min-h-11 px-4 text-sm font-medium text-ink-secondary hover:text-ink bg-canvas border border-line rounded-control cursor-pointer"
                >
                  {t('taxonomy.categories.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isMutating || !name.trim()}
                  className="min-h-11 px-4 text-sm font-semibold text-on-accent bg-accent hover:bg-accent-hover active:bg-accent-active disabled:opacity-50 rounded-control flex items-center gap-2 cursor-pointer"
                >
                  {isMutating && (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>{t('taxonomy.categories.save')}</span>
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
                className="min-h-11 px-4 text-sm font-medium text-ink-secondary hover:text-ink bg-canvas border border-line rounded-control cursor-pointer"
              >
                {t('taxonomy.categories.cancel')}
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
                <span>{t('taxonomy.categories.confirmArchive')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
