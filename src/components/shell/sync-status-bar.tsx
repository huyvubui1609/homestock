import { CloudOff, Loader2, RotateCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOfflineSync } from '@/hooks/use-offline-sync';

export function SyncStatusBar() {
  const { t } = useTranslation();
  const {
    isOnline,
    pendingCount,
    hasStalePending,
    isSyncing,
    failedSync,
    syncNow,
  } = useOfflineSync();

  if (isOnline && pendingCount === 0) return null;

  if (isOnline && isSyncing) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="border-b border-info-border bg-info-soft px-4 py-2 text-sm text-info-text"
      >
        <div className="mx-auto flex max-w-5xl items-center gap-2 lg:px-4">
          <Loader2
            className="size-4 shrink-0 animate-spin"
            aria-hidden="true"
          />
          <span className="tabular-nums">
            {t('sync.status.syncing', { count: pendingCount })}
          </span>
        </div>
      </div>
    );
  }

  if (isOnline && (failedSync || pendingCount > 0)) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="border-b border-warning-border bg-warning-soft px-4 text-sm text-warning-text"
      >
        <div className="mx-auto flex min-h-11 max-w-5xl items-center justify-between gap-2 lg:px-4">
          <span className="tabular-nums">
            {hasStalePending
              ? t('sync.status.stalePending')
              : t('sync.status.pending', { count: pendingCount })}
          </span>
          <button
            type="button"
            onClick={() => void syncNow()}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-3 font-medium"
          >
            <RotateCw className="size-4" aria-hidden="true" />
            <span>{t('common.retry')}</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={
          pendingCount > 0
            ? 'border-b border-warning-border bg-warning-soft px-4 py-2 text-sm text-warning-text'
            : 'border-b border-line bg-surface-subtle px-4 py-2 text-sm text-ink-secondary'
        }
      >
        <div className="mx-auto flex max-w-5xl items-center gap-2 lg:px-4">
          <CloudOff className="size-4 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">
            {pendingCount > 0
              ? hasStalePending
                ? t('sync.status.offlinePendingStale', { count: pendingCount })
                : t('sync.status.offlinePending', { count: pendingCount })
              : t('sync.status.offlineViewing')}
          </span>
        </div>
      </div>
    );
  }

  return null;
}
