import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2, ScanBarcode, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  ConcurrencyConflictError,
  useCreateItem,
  useUpdateItem,
} from '@/hooks/use-item-mutations';
import type {
  CategoryRow,
  ItemRow,
  LocationRow,
  PersonRow,
} from '@/hooks/use-household-snapshot';
import { itemFormSchema } from '@/lib/inventory-validation';
import { z } from 'zod';
import { BarcodeScannerDialog } from '@/components/inventory/barcode-scanner-dialog';
import { ImagePicker } from '@/components/inventory/image-picker';

type ItemFormInput = z.input<typeof itemFormSchema>;
type ItemFormOutput = z.output<typeof itemFormSchema>;

export interface ItemFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  householdId: string;
  item: ItemRow | null;
  categories: CategoryRow[];
  locations: LocationRow[];
  persons: PersonRow[];
  itemPersonIds?: string[];
  items?: ItemRow[];
  onOpenItem?: (item: ItemRow) => void;
}

export function ItemFormDialog({
  isOpen,
  onClose,
  householdId,
  item,
  categories,
  locations,
  persons,
  itemPersonIds = [],
  items = [],
  onOpenItem,
}: ItemFormDialogProps) {
  const { t } = useTranslation();
  const createMutation = useCreateItem(householdId);
  const updateMutation = useUpdateItem(householdId);
  const [conflictWarning, setConflictWarning] = useState(false);
  const [isBarcodeScannerOpen, setIsBarcodeScannerOpen] = useState(false);
  const [draftItemId] = useState(() => crypto.randomUUID());
  const itemId = item?.id ?? draftItemId;

  const defaultValues = useMemo<ItemFormInput>(
    () => ({
      name: item?.name ?? '',
      category_id: item?.category_id ?? '',
      location_id: item?.location_id ?? null,
      person_ids: item ? itemPersonIds : [],
      brand: item?.brand ?? null,
      size_value: item?.size_value ?? null,
      size_unit: item?.size_unit ?? null,
      unit_label: item?.unit_label ?? '',
      min_quantity: item?.min_quantity ?? null,
      restock_to: item?.restock_to ?? null,
      track_expiry: item?.track_expiry ?? false,
      pao_days: item?.pao_days ?? null,
      barcode: item?.barcode ?? null,
      image_path: item?.image_path ?? null,
      note: item?.note ?? null,
      initial_quantity: null,
    }),
    [item, itemPersonIds],
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ItemFormInput, unknown, ItemFormOutput>({
    resolver: zodResolver(itemFormSchema),
    defaultValues,
  });

  useEffect(() => {
    if (!isOpen) return;
    setConflictWarning(false);
    reset(defaultValues);
  }, [isOpen, item, reset, defaultValues]);

  useEffect(() => {
    const handleBarcodePrefill = (event: Event) => {
      const barcode = (event as CustomEvent<string>).detail;
      if (typeof barcode === 'string') {
        setValue('barcode', barcode, { shouldDirty: true });
      }
    };
    window.addEventListener('homestock:barcode-prefill', handleBarcodePrefill);
    return () =>
      window.removeEventListener(
        'homestock:barcode-prefill',
        handleBarcodePrefill,
      );
  }, [setValue]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const trackExpiry = watch('track_expiry');
  const personIds = watch('person_ids') ?? [];
  const activeCategories = categories.filter(
    (category) => category.archived_at === null,
  );
  const activeLocations = locations.filter(
    (location) => location.archived_at === null,
  );
  const activePersons = persons.filter((person) => person.archived_at === null);

  const onSubmit = async (values: ItemFormOutput) => {
    setConflictWarning(false);
    try {
      if (item) {
        await updateMutation.mutateAsync({
          item,
          metadata: {
            name: values.name,
            category_id: values.category_id,
            location_id: values.location_id ?? null,
            brand: values.brand?.trim() || null,
            size_value: values.size_value ?? null,
            size_unit: values.size_unit?.trim() || null,
            unit_label: values.unit_label,
            min_quantity: values.min_quantity ?? null,
            restock_to: values.restock_to ?? null,
            track_expiry: values.track_expiry,
            pao_days: values.track_expiry ? (values.pao_days ?? null) : null,
            barcode: values.barcode?.trim() || null,
            image_path: values.image_path ?? null,
            note: values.note?.trim() || null,
          },
          person_ids: values.person_ids,
        });
      } else {
        await createMutation.mutateAsync({
          itemId,
          name: values.name,
          category_id: values.category_id,
          location_id: values.location_id ?? null,
          person_ids: values.person_ids,
          brand: values.brand?.trim() || null,
          size_value: values.size_value ?? null,
          size_unit: values.size_unit?.trim() || null,
          unit_label: values.unit_label,
          min_quantity: values.min_quantity ?? null,
          restock_to: values.restock_to ?? null,
          track_expiry: values.track_expiry,
          pao_days: values.track_expiry ? (values.pao_days ?? null) : null,
          barcode: values.barcode?.trim() || null,
          image_path: values.image_path ?? null,
          note: values.note?.trim() || null,
          initial_quantity: values.initial_quantity ?? null,
        });
      }
      onClose();
    } catch (error: unknown) {
      if (error instanceof ConcurrencyConflictError) {
        setConflictWarning(true);
      }
    }
  };

  const togglePerson = (personId: string) => {
    const next = personIds.includes(personId)
      ? personIds.filter((candidate) => candidate !== personId)
      : [...personIds, personId];
    setValue('person_ids', next, { shouldDirty: true });
  };

  const isMutating =
    createMutation.isPending || updateMutation.isPending || isSubmitting;
  const mutationError = createMutation.error ?? updateMutation.error;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-form-title"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
    >
      <button
        type="button"
        aria-label={t('common.dismiss')}
        className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
        onClick={() => {
          if (!isMutating) onClose();
        }}
      />
      <div className="relative z-10 flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-card border border-b-0 border-line bg-surface sm:rounded-card sm:border-b">
        <div className="flex min-h-14 items-center justify-between border-b border-line px-4">
          <h2 id="item-form-title" className="text-lg font-bold text-ink">
            {item
              ? t('inventory.form.editTitle')
              : t('inventory.form.createTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isMutating}
            aria-label={t('common.dismiss')}
            className="inline-flex size-11 items-center justify-center rounded-control text-ink-muted hover:bg-surface-subtle"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="min-h-0 overflow-y-auto"
        >
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            {conflictWarning && (
              <div
                role="alert"
                className="col-span-full flex items-start gap-2 rounded-control border border-warning-border bg-warning-soft p-3 text-sm text-warning-text"
              >
                <AlertCircle
                  className="mt-0.5 size-4 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <span>{t('inventory.form.conflictWarning')}</span>
              </div>
            )}
            {mutationError && !conflictWarning && (
              <div
                role="alert"
                className="col-span-full flex items-start gap-2 rounded-control border border-danger-border bg-danger-soft p-3 text-sm text-danger-text"
              >
                <AlertCircle
                  className="mt-0.5 size-4 shrink-0 text-danger"
                  aria-hidden="true"
                />
                <span>{t('inventory.form.saveError')}</span>
              </div>
            )}

            <label className="block sm:col-span-2">
              <span className="mb-1 block text-sm font-medium text-ink">
                {t('inventory.form.name')}
              </span>
              <input
                {...register('name')}
                className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink placeholder:text-ink-muted"
              />
              {errors.name && (
                <span className="mt-1 block text-xs text-danger-text">
                  {t('inventory.form.nameRequired')}
                </span>
              )}
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                {t('inventory.form.category')}
              </span>
              <select
                {...register('category_id')}
                className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
              >
                <option value="" disabled>
                  {t('inventory.form.selectCategory')}
                </option>
                {activeCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {errors.category_id && (
                <span className="mt-1 block text-xs text-danger-text">
                  {t('inventory.form.categoryRequired')}
                </span>
              )}
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                {t('inventory.form.location')}
              </span>
              <select
                {...register('location_id')}
                className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
              >
                <option value="">{t('inventory.form.noLocation')}</option>
                {activeLocations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
              </select>
            </label>

            <fieldset className="sm:col-span-2">
              <legend className="mb-1 text-sm font-medium text-ink">
                {t('inventory.form.persons')}
              </legend>
              <div className="flex flex-wrap gap-2">
                {activePersons.map((person) => {
                  const checked = personIds.includes(person.id);
                  return (
                    <label
                      key={person.id}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-line-strong px-3 text-sm text-ink"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePerson(person.id)}
                        className="size-4"
                      />
                      {person.name}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                {t('inventory.form.brand')}
              </span>
              <input
                {...register('brand')}
                className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-ink">
                  {t('inventory.form.sizeValue')}
                </span>
                <input
                  type="number"
                  step="any"
                  {...register('size_value', {
                    setValueAs: (value) =>
                      value === '' ? null : Number(value),
                  })}
                  className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-ink">
                  {t('inventory.form.sizeUnit')}
                </span>
                <input
                  {...register('size_unit')}
                  className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                {t('inventory.form.unitLabel')}
              </span>
              <input
                {...register('unit_label')}
                className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
              />
              {errors.unit_label && (
                <span className="mt-1 block text-xs text-danger-text">
                  {t('inventory.form.unitRequired')}
                </span>
              )}
            </label>

            <ImagePicker
              householdId={householdId}
              itemId={itemId}
              imagePath={watch('image_path') ?? null}
              onChange={(imagePath) =>
                setValue('image_path', imagePath, { shouldDirty: true })
              }
            />

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                {t('inventory.form.barcode')}
              </span>
              <div className="flex gap-2">
                <input
                  {...register('barcode')}
                  className="min-h-11 min-w-0 flex-1 rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
                />
                <button
                  type="button"
                  onClick={() => setIsBarcodeScannerOpen(true)}
                  aria-label={t('barcode.scanCode')}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-control border border-line-strong text-ink"
                >
                  <ScanBarcode className="size-5" aria-hidden="true" />
                </button>
              </div>
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                {t('inventory.form.minimum')}
              </span>
              <input
                type="number"
                min={0}
                {...register('min_quantity', {
                  setValueAs: (value) => (value === '' ? null : Number(value)),
                })}
                className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                {t('inventory.form.restockTo')}
              </span>
              <input
                type="number"
                min={0}
                {...register('restock_to', {
                  setValueAs: (value) => (value === '' ? null : Number(value)),
                })}
                className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
              />
              {errors.restock_to && (
                <span className="mt-1 block text-xs text-danger-text">
                  {t('inventory.form.restockValidation')}
                </span>
              )}
            </label>

            <label className="flex min-h-11 items-center gap-3 rounded-control border border-line-strong px-3 sm:col-span-2">
              <input
                type="checkbox"
                {...register('track_expiry')}
                className="size-4"
              />
              <span className="text-sm font-medium text-ink">
                {t('inventory.form.trackExpiry')}
              </span>
            </label>

            {trackExpiry && (
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-sm font-medium text-ink">
                  {t('inventory.form.paoDays')}
                </span>
                <input
                  type="number"
                  min={1}
                  {...register('pao_days', {
                    setValueAs: (value) =>
                      value === '' ? null : Number(value),
                  })}
                  className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
                />
              </label>
            )}

            {!item && (
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-sm font-medium text-ink">
                  {t('inventory.form.initialQuantity')}
                </span>
                <input
                  type="number"
                  min={0}
                  {...register('initial_quantity', {
                    setValueAs: (value) =>
                      value === '' ? null : Number(value),
                  })}
                  className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
                />
              </label>
            )}

            <label className="block sm:col-span-2">
              <span className="mb-1 block text-sm font-medium text-ink">
                {t('inventory.form.note')}
              </span>
              <textarea
                {...register('note')}
                rows={3}
                className="min-h-11 w-full resize-y rounded-control border border-line-strong bg-surface px-3 py-2 text-base text-ink"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isMutating}
              className="inline-flex min-h-11 items-center rounded-control border border-line-strong px-4 text-sm font-semibold text-ink"
            >
              {t('common.dismiss')}
            </button>
            <button
              type="submit"
              disabled={isMutating}
              className="inline-flex min-h-11 items-center gap-2 rounded-control bg-accent px-5 text-sm font-semibold text-on-accent disabled:opacity-50"
            >
              {isMutating && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              {item ? t('inventory.form.save') : t('inventory.form.create')}
            </button>
          </div>
        </form>
      </div>
      <BarcodeScannerDialog
        isOpen={isBarcodeScannerOpen}
        householdId={householdId}
        items={items}
        onClose={() => setIsBarcodeScannerOpen(false)}
        onScan={(barcode) => {
          setValue('barcode', barcode, { shouldDirty: true });
          setIsBarcodeScannerOpen(false);
        }}
        onOpenItem={(existingItem) => {
          setIsBarcodeScannerOpen(false);
          onOpenItem?.(existingItem);
        }}
      />
    </div>
  );
}
