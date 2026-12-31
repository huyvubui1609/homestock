import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

interface LoadingSkeletonProps {
  className?: string;
  rows?: number;
  variant?: 'page' | 'list' | 'statistics';
}

export function LoadingSkeleton({
  className,
  rows = 5,
  variant = 'page',
}: LoadingSkeletonProps) {
  const { t } = useTranslation();

  return (
    <section
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn('space-y-5', className)}
    >
      <span className="sr-only">{t('common.loading')}</span>

      {variant === 'statistics' ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="min-h-32 rounded-card border border-line bg-surface p-4"
            >
              <div className="h-4 w-24 animate-pulse rounded-pill bg-surface-subtle" />
              <div className="mt-5 h-8 w-20 animate-pulse rounded-control bg-surface-subtle" />
            </div>
          ))}
        </div>
      ) : (
        <div
          className={cn(
            'h-8 animate-pulse rounded-control bg-surface-subtle',
            variant === 'list' ? 'w-40' : 'w-56',
          )}
        />
      )}

      {variant === 'list' ? (
        <div className="divide-y divide-line rounded-card border border-line bg-surface">
          {Array.from({ length: rows }, (_, index) => (
            <div
              key={index}
              className="flex min-h-16 items-center gap-3 px-4 py-3"
            >
              <div className="size-10 shrink-0 animate-pulse rounded-control bg-surface-subtle" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-4 w-2/3 animate-pulse rounded-pill bg-surface-subtle" />
                <div className="h-3 w-1/3 animate-pulse rounded-pill bg-surface-subtle" />
              </div>
            </div>
          ))}
        </div>
      ) : variant === 'statistics' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="min-h-64 rounded-card border border-line bg-surface p-4"
            >
              <div className="h-5 w-36 animate-pulse rounded-pill bg-surface-subtle" />
              <div className="mt-6 space-y-3">
                {[0, 1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="h-4 animate-pulse rounded-pill bg-surface-subtle"
                    style={{ width: `${88 - row * 12}%` }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-16 animate-pulse rounded-card border border-line bg-surface-subtle"
            />
          ))}
        </div>
      )}
    </section>
  );
}
