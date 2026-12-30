import { useEffect, useState } from 'react';
import { Bell, BellOff, Loader2, ShieldCheck, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNotifications } from '@/hooks/use-notifications';

interface NotificationSettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  householdId: string | null;
}

export function NotificationSettingsDialog({
  isOpen,
  onClose,
  householdId,
}: NotificationSettingsDialogProps) {
  const { t } = useTranslation();
  const notifications = useNotifications(householdId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const savePrefs = async (patch: Partial<typeof notifications.prefs>) => {
    setError(null);
    try {
      await notifications.updatePrefs({
        ...notifications.prefs,
        ...patch,
      });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : t('notifications.errors.save'),
      );
    }
  };

  const pushLabel =
    notifications.status === 'enabled'
      ? t('notifications.status.enabled')
      : notifications.status === 'blocked'
        ? t('notifications.status.blocked')
        : t('notifications.status.default');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notification-settings-title"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
    >
      <button
        type="button"
        aria-label={t('common.dismiss')}
        className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="bg-surface relative z-10 w-full rounded-t-card border border-b-0 border-line sm:max-w-md sm:rounded-card sm:border-b">
        <div className="border-line flex min-h-14 items-center justify-between border-b px-4">
          <h2
            id="notification-settings-title"
            className="text-ink text-lg font-bold"
          >
            {t('notifications.title')}
          </h2>
          <button
            type="button"
            aria-label={t('common.dismiss')}
            onClick={onClose}
            className="text-ink-muted hover:bg-surface-subtle inline-flex size-11 items-center justify-center rounded-control"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-4">
          <section className="rounded-card border border-line bg-surface-subtle p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {notifications.status === 'enabled' ? (
                  <Bell className="text-accent size-5 shrink-0" aria-hidden="true" />
                ) : (
                  <BellOff className="text-ink-muted size-5 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <p className="text-ink text-sm font-semibold">
                    {t('notifications.pushTitle')}
                  </p>
                  <p className="text-ink-muted text-xs">{pushLabel}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={notifications.isPushBusy}
                onClick={() => {
                  setError(null);
                  void (
                    notifications.status === 'enabled'
                      ? notifications.disablePush()
                      : notifications.enablePush()
                  ).catch((caught) =>
                    setError(
                      caught instanceof Error
                        ? caught.message
                        : t('notifications.errors.push'),
                    ),
                  );
                }}
                className="rounded-control border-line-strong bg-surface text-ink inline-flex min-h-11 shrink-0 items-center justify-center border px-3 text-sm font-semibold"
              >
                {notifications.isPushBusy ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : notifications.status === 'enabled' ? (
                  t('notifications.disable')
                ) : (
                  t('notifications.enable')
                )}
              </button>
            </div>
          </section>

          {notifications.isLoadingPrefs ? (
            <div className="text-ink-muted flex min-h-24 items-center justify-center">
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
            </div>
          ) : (
            <div className="space-y-3">
              <label className="border-line flex min-h-14 items-center justify-between gap-3 border-b py-2">
                <span className="text-ink text-sm font-medium">
                  {t('notifications.expirySoon')}
                </span>
                <input
                  type="checkbox"
                  checked={notifications.prefs.expiry_soon}
                  onChange={(event) =>
                    void savePrefs({ expiry_soon: event.target.checked })
                  }
                  className="size-5 accent-[var(--color-accent)]"
                />
              </label>

              {notifications.prefs.expiry_soon && (
                <label className="border-line flex min-h-14 items-center justify-between gap-3 border-b py-2">
                  <span className="text-ink text-sm font-medium">
                    {t('notifications.daysBefore')}
                  </span>
                  <select
                    value={notifications.prefs.expiry_days_before}
                    onChange={(event) =>
                      void savePrefs({
                        expiry_days_before: Number(event.target.value),
                      })
                    }
                    className="border-line-strong bg-surface text-ink min-h-11 rounded-control border px-3 text-sm"
                  >
                    {Array.from({ length: 30 }, (_, index) => index + 1).map(
                      (days) => (
                        <option key={days} value={days}>
                          {t('notifications.days', { count: days })}
                        </option>
                      ),
                    )}
                  </select>
                </label>
              )}

              <label className="border-line flex min-h-14 items-center justify-between gap-3 border-b py-2">
                <span className="text-ink text-sm font-medium">
                  {t('notifications.expired')}
                </span>
                <input
                  type="checkbox"
                  checked={notifications.prefs.expired}
                  onChange={(event) =>
                    void savePrefs({ expired: event.target.checked })
                  }
                  className="size-5 accent-[var(--color-accent)]"
                />
              </label>

              <label className="flex min-h-14 items-center justify-between gap-3 py-2">
                <span className="text-ink text-sm font-medium">
                  {t('notifications.lowStock')}
                </span>
                <input
                  type="checkbox"
                  checked={notifications.prefs.low_stock}
                  onChange={(event) =>
                    void savePrefs({ low_stock: event.target.checked })
                  }
                  className="size-5 accent-[var(--color-accent)]"
                />
              </label>
            </div>
          )}

          {notifications.isUpdatingPrefs && (
            <p className="text-ink-muted flex items-center gap-2 text-xs">
              <ShieldCheck className="size-4" aria-hidden="true" />
              {t('notifications.saving')}
            </p>
          )}
          {error && (
            <p role="alert" className="text-danger-text text-sm">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
