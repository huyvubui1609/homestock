import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Home, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { HouseholdWizard } from '@/components/household/household-wizard';
import { useHousehold } from '@/hooks/use-household';
import { ROLE_LABEL_KEYS } from '@/lib/household-validation';
import { cn } from '@/lib/utils';

export interface HouseholdSwitcherProps {
  onOpenWizard?: () => void;
  className?: string;
}

export function HouseholdSwitcher({
  onOpenWizard,
  className,
}: HouseholdSwitcherProps) {
  const { t } = useTranslation();
  const { currentHousehold, currentHouseholdId, households, switchHousehold } =
    useHousehold();

  const [isOpen, setIsOpen] = useState(false);
  const [isInternalWizardOpen, setIsInternalWizardOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelectHousehold = async (householdId: string) => {
    setIsOpen(false);
    if (householdId !== currentHouseholdId) {
      await switchHousehold(householdId);
    }
  };

  const handleCreateNewClick = () => {
    setIsOpen(false);
    if (onOpenWizard) {
      onOpenWizard();
    } else {
      setIsInternalWizardOpen(true);
    }
  };

  const currentRoleLabel = currentHousehold
    ? t(ROLE_LABEL_KEYS[currentHousehold.role])
    : null;

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label={t('shell.householdSwitcherLabel')}
        onClick={() => setIsOpen((prev) => !prev)}
        className="rounded-control border-line-strong bg-surface text-ink hover:bg-surface-subtle active:bg-line inline-flex min-h-11 min-w-11 max-w-[16rem] items-center gap-2 border px-3 text-sm font-medium transition-colors duration-150 ease-out cursor-pointer"
      >
        <Home
          className={cn(
            'size-4 shrink-0',
            currentHousehold ? 'text-accent' : 'text-ink-secondary',
          )}
          aria-hidden="true"
        />
        <span className="truncate">
          {currentHousehold?.name ?? t('household.switcher.noHouseholdSelected')}
        </span>

        {currentRoleLabel ? (
          <span className="bg-accent-soft text-accent-text rounded-pill px-1.5 py-0.5 text-xs font-semibold shrink-0">
            {currentRoleLabel}
          </span>
        ) : null}

        <ChevronDown
          className={cn(
            'text-ink-secondary size-4 shrink-0 transition-transform duration-150 ease-out',
            isOpen && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {/* Dropdown menu */}
      {isOpen ? (
        <div
          role="menu"
          aria-label={t('household.switcher.title')}
          className="border-line bg-surface rounded-card shadow-md absolute right-0 top-full z-30 mt-1.5 w-72 max-w-[calc(100vw-2rem)] border p-2"
        >
          <div className="text-ink-secondary px-2 py-1 text-xs font-semibold uppercase tracking-wider">
            {t('household.switcher.title')}
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            {households.length === 0 ? (
              <div className="text-ink-muted px-2 py-2 text-xs italic">
                {t('household.switcher.noHouseholdSelected')}
              </div>
            ) : (
              households.map((h) => {
                const isActive = h.household_id === currentHouseholdId;
                return (
                  <button
                    key={h.household_id}
                    role="menuitem"
                    type="button"
                    onClick={() => handleSelectHousehold(h.household_id)}
                    className={cn(
                      'rounded-control flex min-h-11 w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-sm transition-colors duration-150 ease-out cursor-pointer',
                      isActive
                        ? 'bg-accent-soft text-accent-text font-semibold'
                        : 'text-ink hover:bg-surface-subtle',
                    )}
                  >
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate">{h.name}</span>
                      <span className="text-ink-muted text-xs">
                        {t('household.switcher.memberCount', {
                          count: h.member_count,
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={cn(
                          'rounded-pill px-1.5 py-0.5 text-xs font-medium',
                          isActive
                            ? 'bg-accent text-on-accent'
                            : 'border-line bg-surface-subtle text-ink-secondary border',
                        )}
                      >
                        {t(ROLE_LABEL_KEYS[h.role])}
                      </span>
                      {isActive ? (
                        <Check
                          className="text-accent size-4 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <div className="size-4 shrink-0" />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="border-line my-1 border-t" />

          {/* Action to create new household */}
          <button
            type="button"
            role="menuitem"
            onClick={handleCreateNewClick}
            className="rounded-control text-accent hover:bg-accent-soft flex min-h-11 w-full items-center gap-2 px-2.5 py-2 text-sm font-semibold transition-colors duration-150 ease-out cursor-pointer"
          >
            <Plus className="size-4 shrink-0" aria-hidden="true" />
            <span>{t('household.switcher.createNew')}</span>
          </button>
        </div>
      ) : null}

      {/* Internal wizard dialog when onOpenWizard is not passed */}
      {!onOpenWizard ? (
        <HouseholdWizard
          isOpen={isInternalWizardOpen}
          onClose={() => setIsInternalWizardOpen(false)}
          onSuccess={() => setIsInternalWizardOpen(false)}
        />
      ) : null}
    </div>
  );
}
