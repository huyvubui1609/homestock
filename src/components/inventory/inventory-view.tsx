import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  PackagePlus,
  Search,
  SlidersHorizontal,
  ScanBarcode,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/shell/empty-state';
import { InventoryItemRow } from '@/components/inventory/item-row';
import { ItemDetailDialog } from '@/components/inventory/item-detail-dialog';
import { ItemFormDialog } from '@/components/inventory/item-form-dialog';
import { useHousehold } from '@/hooks/use-household';
import { useHouseholdSnapshot } from '@/hooks/use-household-snapshot';
import type { ItemRow as HouseholdItemRow } from '@/hooks/use-household-snapshot';
import {
  matchesInventorySearch,
  matchesInventoryStatusFilter,
  type InventoryStatusFilter,
} from '@/lib/inventory-validation';
import { cn } from '@/lib/utils';
import { BarcodeScannerDialog } from '@/components/inventory/barcode-scanner-dialog';

type InventoryGrouping = 'category' | 'location' | 'person';

export function InventoryView() {
  const { t } = useTranslation();
  const { currentHouseholdId } = useHousehold();
  const {
    items,
    lots,
    itemPersons,
    categories,
    locations,
    persons,
    callerRole,
    isLoading,
    error,
    refetch,
  } = useHouseholdSnapshot(currentHouseholdId);
  const [grouping, setGrouping] = useState<InventoryGrouping>('category');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [locationId, setLocationId] = useState('all');
  const [personId, setPersonId] = useState('all');
  const [statusFilter, setStatusFilter] =
    useState<InventoryStatusFilter>('all');
  const [selectedItem, setSelectedItem] = useState<HouseholdItemRow | null>(
    null,
  );
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<HouseholdItemRow | null>(null);
  const [editingPersonIds, setEditingPersonIds] = useState<string[]>([]);
  const [isBarcodeScannerOpen, setIsBarcodeScannerOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const canMutate =
    callerRole === 'owner' || callerRole === 'admin' || callerRole === 'member';

  useEffect(() => {
    const openCreateForm = () => {
      setEditingItem(null);
      setEditingPersonIds([]);
      setIsFormOpen(true);
    };
    window.addEventListener('homestock:add-item', openCreateForm);
    const openItemById = (event: Event) => {
      const itemId = (event as CustomEvent<string>).detail;
      const item = items.find((candidate) => candidate.id === itemId);
      if (item) setSelectedItem(item);
    };
    window.addEventListener('homestock:open-item', openItemById);
    return () => {
      window.removeEventListener('homestock:add-item', openCreateForm);
      window.removeEventListener('homestock:open-item', openItemById);
    };
  }, [items]);

  useEffect(() => {
    if (!selectedItem) return;
    const latestItem = items.find((item) => item.id === selectedItem.id);
    if (latestItem && latestItem !== selectedItem) setSelectedItem(latestItem);
  }, [items, selectedItem]);

  const activeItems = useMemo(
    () => items.filter((item) => item.archived_at === null),
    [items],
  );

  const filteredItems = useMemo(() => {
    return activeItems.filter((item) => {
      if (categoryId !== 'all' && item.category_id !== categoryId) return false;
      if (locationId !== 'all' && item.location_id !== locationId) return false;
      if (personId !== 'all') {
        const assigned = itemPersons.some(
          (relation) =>
            relation.item_id === item.id && relation.person_id === personId,
        );
        if (!assigned) return false;
      }

      const category = categories.find(
        (candidate) => candidate.id === item.category_id,
      );
      const location = locations.find(
        (candidate) => candidate.id === item.location_id,
      );
      const assignedPersonNames = itemPersons
        .filter((relation) => relation.item_id === item.id)
        .map(
          (relation) =>
            persons.find((person) => person.id === relation.person_id)?.name,
        )
        .filter((name): name is string => Boolean(name));
      if (
        !matchesInventorySearch(item.name, search, [
          item.brand ?? '',
          item.unit_label,
          category?.name ?? '',
          location?.name ?? '',
          ...assignedPersonNames,
        ])
      ) {
        return false;
      }

      const itemLots = lots.filter((lot) => lot.item_id === item.id);
      return matchesInventoryStatusFilter(item, itemLots, statusFilter);
    });
  }, [
    activeItems,
    categoryId,
    categories,
    itemPersons,
    locationId,
    locations,
    lots,
    personId,
    persons,
    search,
    statusFilter,
  ]);

  const groupedItems = useMemo(() => {
    const groups = new Map<
      string,
      { id: string; label: string; items: HouseholdItemRow[] }
    >();

    for (const item of filteredItems) {
      let id = 'uncategorized';
      let label = t('inventory.group.uncategorized');

      if (grouping === 'category') {
        const category = categories.find(
          (candidate) => candidate.id === item.category_id,
        );
        id = item.category_id;
        label = category?.name ?? t('inventory.group.uncategorized');
      } else if (grouping === 'location') {
        const location = locations.find(
          (candidate) => candidate.id === item.location_id,
        );
        id = item.location_id ?? 'whole-household';
        label = location?.name ?? t('inventory.group.noLocation');
      } else {
        const relations = itemPersons.filter(
          (relation) => relation.item_id === item.id,
        );
        if (relations.length === 0) {
          id = 'whole-household';
          label = t('inventory.group.wholeHousehold');
        } else {
          const names = relations
            .map(
              (relation) =>
                persons.find((person) => person.id === relation.person_id)
                  ?.name,
            )
            .filter((name): name is string => Boolean(name));
          id = relations
            .map((relation) => relation.person_id)
            .sort()
            .join(',');
          label = names.join(', ') || t('inventory.group.wholeHousehold');
        }
      }

      const group = groups.get(id) ?? { id, label, items: [] };
      group.items.push(item);
      groups.set(id, group);
    }

    return [...groups.values()].sort((left, right) =>
      left.label.localeCompare(right.label, 'vi'),
    );
  }, [categories, filteredItems, grouping, itemPersons, locations, persons, t]);

  if (!currentHouseholdId) {
    return (
      <EmptyState
        icon={PackagePlus}
        title={t('household.noHouseholdsTitle')}
        description={t('household.noHouseholdsDescription')}
        actionLabel={t('household.createFirstHouseholdAction')}
        onAction={() => undefined}
      />
    );
  }

  if (isLoading && items.length === 0) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <Loader2
          className="size-6 animate-spin text-accent"
          aria-hidden="true"
        />
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-card border border-danger-border bg-danger-soft p-4 text-danger-text"
      >
        <AlertCircle
          className="mt-0.5 size-5 shrink-0 text-danger"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{t('inventory.loadError')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-3 inline-flex min-h-11 items-center justify-center rounded-control border border-line-strong px-4 text-sm font-semibold"
          >
            {t('common.retry')}
          </button>
        </div>
      </div>
    );
  }

  const openCreateForm = () => {
    setEditingItem(null);
    setEditingPersonIds([]);
    setIsFormOpen(true);
  };

  if (activeItems.length === 0) {
    return (
      <>
        <EmptyState
          icon={PackagePlus}
          title={t('inventory.emptyTitle')}
          description={t('inventory.emptyDescription')}
          actionLabel={t('inventory.emptyAction')}
          onAction={openCreateForm}
        />
        <ItemFormDialog
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          householdId={currentHouseholdId}
          item={null}
          categories={categories}
          locations={locations}
          persons={persons}
          itemPersonIds={editingPersonIds}
          items={activeItems}
          onOpenItem={(item) => {
            setIsFormOpen(false);
            setSelectedItem(item);
          }}
        />
      </>
    );
  }

  const groupingOptions: {
    id: InventoryGrouping;
    label: string;
  }[] = [
    { id: 'category', label: t('inventory.group.category') },
    { id: 'location', label: t('inventory.group.location') },
    { id: 'person', label: t('inventory.group.person') },
  ];

  const statusOptions: {
    id: InventoryStatusFilter;
    label: string;
  }[] = [
    { id: 'all', label: t('inventory.filters.all') },
    { id: 'low_stock', label: t('inventory.status.lowStock') },
    { id: 'out_of_stock', label: t('inventory.status.outOfStock') },
    { id: 'expiring_soon', label: t('inventory.status.expiringSoon') },
    { id: 'opened', label: t('inventory.status.open') },
  ];

  const activeFilterCount = [categoryId, locationId, personId].filter(
    (value) => value !== 'all',
  ).length;

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-ink">{t('inventory.title')}</h1>
        <button
          type="button"
          onClick={openCreateForm}
          disabled={!canMutate}
          className="inline-flex min-h-11 items-center gap-2 rounded-control bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover active:bg-accent-active disabled:cursor-not-allowed disabled:opacity-50"
        >
          <PackagePlus className="size-4" aria-hidden="true" />
          {t('inventory.emptyAction')}
        </button>
      </div>

      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            className="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('inventory.searchPlaceholder')}
            className="min-h-11 w-full rounded-control border border-line-strong bg-surface py-2 pr-3 pl-10 text-base text-ink placeholder:text-ink-muted focus:border-accent"
          />
        </div>
        <button
          type="button"
          onClick={() => setIsFilterOpen((open) => !open)}
          aria-expanded={isFilterOpen}
          aria-controls="inventory-filter-panel"
          aria-label={
            activeFilterCount > 0
              ? t('inventory.filters.activeLabel', { count: activeFilterCount })
              : t('inventory.filters.label')
          }
          className={cn(
            'inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-control border px-2 text-sm font-semibold sm:hidden',
            activeFilterCount > 0
              ? 'border-accent/40 bg-accent-soft text-accent-text'
              : 'border-line-strong text-ink',
          )}
        >
          <SlidersHorizontal className="size-5" aria-hidden="true" />
          {activeFilterCount > 0 && (
            <span className="tabular-nums">{activeFilterCount}</span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setIsBarcodeScannerOpen(true)}
          disabled={!canMutate}
          aria-label={t('barcode.scanCode')}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-control border border-line-strong text-ink"
        >
          <ScanBarcode className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div
        role="tablist"
        aria-label={t('inventory.group.label')}
        className="flex gap-2 overflow-x-auto"
      >
        {groupingOptions.map((option) => (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={grouping === option.id}
            onClick={() => setGrouping(option.id)}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center rounded-control px-3.5 text-sm font-semibold',
              grouping === option.id
                ? 'border border-accent/40 bg-accent-soft text-accent-text'
                : 'border border-transparent text-ink-secondary hover:bg-surface-subtle',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div
        id="inventory-filter-panel"
        className={cn(
          'grid-cols-1 gap-2 sm:grid sm:grid-cols-3',
          isFilterOpen ? 'grid' : 'hidden',
        )}
      >
        <select
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          aria-label={t('inventory.filters.category')}
          className="min-h-11 rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
        >
          <option value="all">{t('inventory.filters.allCategories')}</option>
          {categories
            .filter((category) => category.archived_at === null)
            .map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
        </select>
        <select
          value={locationId}
          onChange={(event) => setLocationId(event.target.value)}
          aria-label={t('inventory.filters.location')}
          className="min-h-11 rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
        >
          <option value="all">{t('inventory.filters.allLocations')}</option>
          {locations
            .filter((location) => location.archived_at === null)
            .map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
        </select>
        <select
          value={personId}
          onChange={(event) => setPersonId(event.target.value)}
          aria-label={t('inventory.filters.person')}
          className="min-h-11 rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
        >
          <option value="all">{t('inventory.filters.allPersons')}</option>
          {persons
            .filter((person) => person.archived_at === null)
            .map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
        </select>
      </div>

      <div
        role="group"
        aria-label={t('inventory.filters.label')}
        className="flex gap-2 overflow-x-auto"
      >
        {statusOptions.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setStatusFilter(option.id)}
            aria-pressed={statusFilter === option.id}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center rounded-control px-3 text-sm font-semibold',
              statusFilter === option.id
                ? 'bg-accent text-on-accent'
                : 'border border-line-strong text-ink-secondary hover:bg-surface-subtle',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={Search}
          title={t('inventory.noMatchesTitle')}
          description={t('inventory.noMatchesDescription')}
          actionLabel={t('inventory.clearFilters')}
          onAction={() => {
            setSearch('');
            setCategoryId('all');
            setLocationId('all');
            setPersonId('all');
            setStatusFilter('all');
          }}
        />
      ) : (
        <div className="space-y-5">
          {groupedItems.map((group) => (
            <section
              key={group.id}
              aria-labelledby={`inventory-group-${group.id}`}
            >
              <h2
                id={`inventory-group-${group.id}`}
                className="mb-1 text-sm font-bold text-ink"
              >
                {group.label}
                <span className="ml-2 font-normal text-ink-muted tabular-nums">
                  {group.items.length}
                </span>
              </h2>
              <div className="overflow-hidden rounded-card border border-line">
                {group.items.map((item) => (
                  <InventoryItemRow
                    key={item.id}
                    item={item}
                    lots={lots}
                    categories={categories}
                    locations={locations}
                    canMutate={canMutate}
                    onOpen={setSelectedItem}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {selectedItem && (
        <ItemDetailDialog
          isOpen
          item={selectedItem}
          householdId={currentHouseholdId}
          lots={lots.filter((lot) => lot.item_id === selectedItem.id)}
          categories={categories}
          locations={locations}
          persons={persons}
          itemPersons={itemPersons.filter(
            (relation) => relation.item_id === selectedItem.id,
          )}
          canMutate={canMutate}
          onClose={() => setSelectedItem(null)}
          onEdit={(item) => {
            setSelectedItem(null);
            setEditingItem(item);
            setEditingPersonIds(
              itemPersons
                .filter((relation) => relation.item_id === item.id)
                .map((relation) => relation.person_id),
            );
            setIsFormOpen(true);
          }}
        />
      )}

      <ItemFormDialog
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingItem(null);
          setEditingPersonIds([]);
        }}
        householdId={currentHouseholdId}
        item={editingItem}
        categories={categories}
        locations={locations}
        persons={persons}
        itemPersonIds={editingPersonIds}
        items={activeItems}
        onOpenItem={(item) => {
          setIsFormOpen(false);
          setSelectedItem(item);
        }}
      />
      <BarcodeScannerDialog
        isOpen={isBarcodeScannerOpen}
        householdId={currentHouseholdId}
        items={activeItems}
        onClose={() => setIsBarcodeScannerOpen(false)}
        onScan={(barcode) => {
          setIsBarcodeScannerOpen(false);
          setEditingItem(null);
          setEditingPersonIds([]);
          setIsFormOpen(true);
          window.dispatchEvent(
            new CustomEvent('homestock:barcode-prefill', { detail: barcode }),
          );
        }}
        onOpenItem={(item) => {
          setIsBarcodeScannerOpen(false);
          setSelectedItem(item);
        }}
      />
    </div>
  );
}
