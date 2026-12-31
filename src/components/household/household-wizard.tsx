import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  AlertCircle,
  Baby,
  Check,
  Home,
  Info,
  Loader2,
  PawPrint,
  Sparkles,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useHousehold } from '@/hooks/use-household';
import { getErrorMessageKey } from '@/lib/error-messages';
import {
  PRESET_GROUP_TAGS,
  householdNameSchema,
  toggleGroupTag,
  type PresetGroupTag,
} from '@/lib/household-validation';
import { cn } from '@/lib/utils';
import { NativeDialog } from '@/components/native-dialog';

export interface HouseholdWizardProps {
  isOpen: boolean;
  onClose?: () => void;
  onSuccess?: (householdId: string) => void;
  className?: string;
}

const TAG_ICONS: Record<PresetGroupTag['key'], ReactNode> = {
  baby: <Baby className="size-5 shrink-0" aria-hidden="true" />,
  pets: <PawPrint className="size-5 shrink-0" aria-hidden="true" />,
  cosmetics: <Sparkles className="size-5 shrink-0" aria-hidden="true" />,
};

export function HouseholdWizard({
  isOpen,
  onClose,
  onSuccess,
  className,
}: HouseholdWizardProps) {
  const { t } = useTranslation();
  const { createHousehold } = useHousehold();

  const [name, setName] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Close on Escape key press
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting && onClose) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      setName('');
      setSelectedTags([]);
      setFieldError(null);
      setGeneralError(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleTagToggle = (tagKey: string) => {
    setSelectedTags((prev) => toggleGroupTag(prev, tagKey));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFieldError(null);
    setGeneralError(null);

    const parseResult = householdNameSchema.safeParse(name);
    if (!parseResult.success) {
      const issue = parseResult.error.issues[0];
      setFieldError(
        issue ? t(issue.message) : t('household.wizard.errors.nameRequired'),
      );
      return;
    }

    const validatedName = parseResult.data;
    setIsSubmitting(true);

    const { data, error } = await createHousehold(validatedName, selectedTags);
    setIsSubmitting(false);

    if (error || !data) {
      setGeneralError(
        t(getErrorMessageKey(error, 'household.wizard.errors.generic')),
      );
      return;
    }

    onSuccess?.(data.household_id);
    onClose?.();
  };

  return (
    <NativeDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose?.();
      }}
      ariaLabelledby="household-wizard-title"
      closeOnBackdrop={false}
      className={cn('z-50 flex items-center justify-center p-4', className)}
    >
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-y-auto rounded-card border border-line bg-surface p-6 shadow-lg sm:p-7">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-text"
            >
              <Home className="size-6" strokeWidth={2} />
            </div>
            <div>
              <h2
                id="household-wizard-title"
                className="text-xl font-semibold tracking-tight text-ink"
              >
                {t('household.wizard.title')}
              </h2>
              <p className="mt-0.5 text-sm text-ink-secondary">
                {t('household.wizard.description')}
              </p>
            </div>
          </div>

          {onClose ? (
            <button
              type="button"
              aria-label={t('common.dismiss')}
              onClick={onClose}
              disabled={isSubmitting}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-control text-ink-secondary transition-colors duration-150 ease-out hover:bg-surface-subtle hover:text-ink"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* General error alert */}
        {generalError ? (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-control border border-danger-border bg-danger-soft p-3 text-sm leading-relaxed text-danger-text"
          >
            <AlertCircle className="size-5 shrink-0" aria-hidden="true" />
            <span className="min-w-0">{generalError}</span>
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-5"
        >
          {/* Household Name Input */}
          <div>
            <label
              htmlFor="wizard-household-name"
              className="block text-sm font-medium text-ink"
            >
              {t('household.wizard.nameLabel')}
            </label>
            <input
              id="wizard-household-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldError) setFieldError(null);
              }}
              placeholder={t('household.wizard.namePlaceholder')}
              aria-invalid={Boolean(fieldError)}
              aria-describedby={
                fieldError ? 'wizard-household-name-error' : undefined
              }
              disabled={isSubmitting}
              className={cn(
                'mt-1.5 flex min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink transition-colors duration-150 ease-out placeholder:text-ink-muted focus-visible:outline-2',
                fieldError && 'border-danger text-danger',
              )}
            />
            {fieldError ? (
              <p
                id="wizard-household-name-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-danger"
              >
                {fieldError}
              </p>
            ) : null}
          </div>

          {/* Group Category Tags Selector */}
          <div>
            <div className="mb-2">
              <span className="block text-sm font-semibold text-ink">
                {t('household.wizard.tagsTitle')}
              </span>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {t('household.wizard.tagsDescription')}
              </p>
            </div>

            <div
              role="group"
              aria-label={t('household.wizard.tagsTitle')}
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
            >
              {PRESET_GROUP_TAGS.map((tag) => {
                const isSelected = selectedTags.includes(tag.key);
                return (
                  <button
                    key={tag.key}
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    onClick={() => handleTagToggle(tag.key)}
                    disabled={isSubmitting}
                    className={cn(
                      'flex min-h-12 cursor-pointer flex-col justify-center rounded-control border p-3 text-left transition-colors duration-150 ease-out',
                      isSelected
                        ? 'border-accent bg-accent-soft text-accent-text shadow-xs'
                        : 'border-line bg-surface text-ink hover:bg-surface-subtle',
                    )}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-2">
                        {TAG_ICONS[tag.key]}
                        <span className="text-sm font-semibold">
                          {t(tag.titleKey)}
                        </span>
                      </div>
                      <div
                        className={cn(
                          'flex size-5 shrink-0 items-center justify-center rounded-full border text-xs',
                          isSelected
                            ? 'border-accent bg-accent text-on-accent'
                            : 'border-line-strong bg-surface',
                        )}
                      >
                        {isSelected ? (
                          <Check className="size-3.5 stroke-[3]" />
                        ) : null}
                      </div>
                    </div>
                    <span className="mt-1 text-xs leading-normal text-ink-secondary">
                      {t(tag.descriptionKey)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Core categories inclusion notice */}
            <div className="mt-3 flex items-center gap-2 rounded-control border border-info-border bg-info-soft px-3 py-2 text-xs text-info-text">
              <Info className="size-4 shrink-0" aria-hidden="true" />
              <span>{t('household.wizard.coreIncludedNotice')}</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {onClose ? (
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control border border-line-strong bg-surface px-4 text-base font-medium text-ink transition-colors duration-150 ease-out hover:bg-surface-subtle"
              >
                {t('household.wizard.cancelButton')}
              </button>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-control bg-accent px-5 text-base font-semibold text-on-accent transition-colors duration-150 ease-out hover:bg-accent-hover active:bg-accent-active disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                  <span>{t('household.wizard.creatingButton')}</span>
                </>
              ) : (
                <span>{t('household.wizard.createButton')}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </NativeDialog>
  );
}
