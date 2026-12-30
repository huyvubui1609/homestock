import { useEffect, useState } from 'react';
import {
  Link,
  Outlet,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router';
import {
  AlertCircle,
  BarChart3,
  Home,
  Package,
  Plus,
  ScanBarcode,
  ShoppingCart,
  Bell,
  Settings,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { HouseholdSwitcher } from '@/components/household/household-switcher';
import { HouseholdWizard } from '@/components/household/household-wizard';
import { EmptyState } from '@/components/shell/empty-state';
import { useAuth } from '@/hooks/use-auth';
import { useHousehold } from '@/hooks/use-household';
import { cn } from '@/lib/utils';
import { BarcodeScannerDialog } from '@/components/inventory/barcode-scanner-dialog';
import { useHouseholdSnapshot } from '@/hooks/use-household-snapshot';
import { SyncStatusBar } from '@/components/shell/sync-status-bar';
import { NotificationSettingsDialog } from '@/components/notifications/notification-settings-dialog';
import { HouseholdSettingsView } from '@/components/settings/household-settings-view';

const navItems = [
  {
    to: '/',
    labelKey: 'navigation.needsAttention',
    icon: AlertCircle,
  },
  {
    to: '/inventory',
    labelKey: 'navigation.inventory',
    icon: Package,
  },
  {
    to: '/shopping',
    labelKey: 'navigation.shopping',
    icon: ShoppingCart,
  },
  {
    to: '/stats',
    labelKey: 'navigation.stats',
    icon: BarChart3,
  },
  {
    to: '/household',
    labelKey: 'navigation.household',
    icon: Home,
  },
] as const;

const FAB_ROUTES = new Set(['/', '/inventory']);

interface AppShellProps {
  notice: string | null;
  onNotice: (message: string | null) => void;
}

export function AppShell({ notice, onNotice }: AppShellProps) {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const {
    households,
    currentHouseholdId,
    isLoading: isHouseholdLoading,
  } = useHousehold();
  const { items } = useHouseholdSnapshot(currentHouseholdId);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isBarcodeScannerOpen, setIsBarcodeScannerOpen] = useState(false);
  const [isNotificationSettingsOpen, setIsNotificationSettingsOpen] =
    useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const navigate = useNavigate();

  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const showFab = FAB_ROUTES.has(pathname) && households.length > 0;

  useEffect(() => {
    const handleOfflineNotice = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      if (event.detail === 'sync.queueSaved') {
        onNotice(t('sync.queueSaved'));
      } else if (typeof event.detail === 'string') {
        onNotice(t(event.detail));
      }
    };
    window.addEventListener('homestock:notice', handleOfflineNotice);
    return () =>
      window.removeEventListener('homestock:notice', handleOfflineNotice);
  }, [onNotice, t]);

  useEffect(() => {
    const openScanner = () => setIsBarcodeScannerOpen(true);
    window.addEventListener('homestock:open-scanner', openScanner);
    return () =>
      window.removeEventListener('homestock:open-scanner', openScanner);
  }, []);

  const handleDeferredAction = (actionLabel: string) => {
    onNotice(t('shell.comingSoonAction', { action: actionLabel }));
  };

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 lg:max-w-none lg:px-6">
          <h1 className="min-w-0 text-xl font-semibold tracking-tight break-words text-ink">
            {t('common.appName')}
          </h1>
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              aria-label={t('notifications.title')}
              onClick={() => setIsNotificationSettingsOpen(true)}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-ink-muted hover:bg-surface-subtle"
            >
              <Bell className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={t('settings.title')}
              onClick={() => setIsSettingsOpen(true)}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-ink-muted hover:bg-surface-subtle"
            >
              <Settings className="size-5" aria-hidden="true" />
            </button>
            <HouseholdSwitcher onOpenWizard={() => setIsWizardOpen(true)} />
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <nav
          aria-label={t('navigation.ariaLabel')}
          className="sticky bottom-0 z-20 order-2 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:static lg:order-1 lg:w-60 lg:shrink-0 lg:border-t-0 lg:border-r lg:py-4"
        >
          <ul className="mx-auto grid max-w-lg grid-cols-5 gap-2 px-2 py-2 lg:mx-0 lg:max-w-none lg:grid-cols-1 lg:gap-1.5 lg:px-3 lg:py-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to} className="min-w-0">
                  <Link
                    to={item.to}
                    activeOptions={{ exact: item.to === '/' }}
                    activeProps={{
                      'aria-current': 'page',
                      className:
                        'bg-accent-soft text-accent-text font-semibold',
                    }}
                    inactiveProps={{
                      className:
                        'text-ink-secondary hover:bg-surface-subtle hover:text-ink font-medium',
                    }}
                    className="flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-control px-1 py-1.5 text-center text-xs leading-tight transition-colors duration-150 ease-out active:bg-line lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:py-2 lg:text-left lg:text-sm"
                  >
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    <span className="max-w-full truncate">
                      {t(item.labelKey)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="order-1 flex min-w-0 flex-1 flex-col lg:order-2">
          <SyncStatusBar />

          {notice ? (
            <div
              role="status"
              aria-live="polite"
              className="border-b border-info-border bg-info-soft px-4 py-2 text-sm text-info-text"
            >
              <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 lg:px-4">
                <span className="min-w-0">{notice}</span>
                <button
                  type="button"
                  aria-label={t('common.dismiss')}
                  onClick={() => onNotice(null)}
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-control transition-colors duration-150 ease-out hover:bg-surface"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}

          <main
            className={cn(
              'mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 lg:px-8 lg:py-8',
              showFab && 'pb-24 lg:pb-24',
            )}
          >
            {isAuthenticated &&
            !isHouseholdLoading &&
            households.length === 0 ? (
              <EmptyState
                icon={Home}
                title={t('household.noHouseholdsTitle')}
                description={t('household.noHouseholdsDescription')}
                actionLabel={t('household.createFirstHouseholdAction')}
                onAction={() => setIsWizardOpen(true)}
              />
            ) : (
              <Outlet />
            )}
            <footer className="mt-auto pt-8 text-center">
              <Link
                to="/privacy"
                className="inline-flex min-h-11 items-center justify-center px-4 text-sm font-medium text-ink-secondary hover:text-ink"
              >
                {t('privacy.title')}
              </Link>
            </footer>
          </main>
        </div>
      </div>

      <HouseholdWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onSuccess={() => setIsWizardOpen(false)}
      />

      <NotificationSettingsDialog
        isOpen={isNotificationSettingsOpen}
        onClose={() => setIsNotificationSettingsOpen(false)}
        householdId={currentHouseholdId}
      />

      <HouseholdSettingsView
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        householdId={currentHouseholdId}
      />

      {showFab ? (
        <div
          role="group"
          aria-label={t('shell.fabGroupLabel')}
          className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-2 lg:right-6 lg:bottom-6"
        >
          <button
            type="button"
            onClick={() => setIsBarcodeScannerOpen(true)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-pill border border-line-strong bg-surface px-4 text-sm font-medium text-ink shadow-fab transition-[color,background-color,border-color,transform] duration-150 ease-out hover:bg-surface-subtle hover:shadow-fab-hover active:scale-[0.98] active:bg-line"
          >
            <ScanBarcode className="size-5 shrink-0" aria-hidden="true" />
            <span>{t('shell.fabScan')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (pathname === '/inventory') {
                window.dispatchEvent(new Event('homestock:add-item'));
              } else {
                handleDeferredAction(t('shell.fabAdd'));
              }
            }}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-pill bg-accent px-5 text-sm font-semibold text-on-accent shadow-fab transition-[color,background-color,transform] duration-150 ease-out hover:bg-accent-hover hover:shadow-fab-hover active:scale-[0.98] active:bg-accent-active"
          >
            <Plus className="size-5 shrink-0" aria-hidden="true" />
            <span>{t('shell.fabAdd')}</span>
          </button>
        </div>
      ) : null}
      {currentHouseholdId && (
        <BarcodeScannerDialog
          isOpen={isBarcodeScannerOpen}
          householdId={currentHouseholdId}
          items={items}
          onClose={() => setIsBarcodeScannerOpen(false)}
          onScan={(barcode) => {
            setIsBarcodeScannerOpen(false);
            void navigate({ to: '/inventory' });
            window.dispatchEvent(
              new CustomEvent('homestock:barcode-prefill', { detail: barcode }),
            );
          }}
          onOpenItem={(item) => {
            setIsBarcodeScannerOpen(false);
            void navigate({ to: '/inventory' });
            window.dispatchEvent(
              new CustomEvent('homestock:open-item', { detail: item.id }),
            );
          }}
        />
      )}
    </div>
  );
}
