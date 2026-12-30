import { useState } from 'react';
import {
  BarChart3,
  Loader2,
  ReceiptText,
  Store,
  Tags,
  TrendingDown,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useHousehold } from '@/hooks/use-household';
import { useStatistics } from '@/hooks/use-statistics';
import {
  calculateAverageMonthlySpending,
  calculatePercentage,
  formatMonthLabel,
  formatVnd,
} from '@/lib/statistics';
import { cn } from '@/lib/utils';

type StatisticsRange = 3 | 6 | 12;

export function StatisticsView() {
  const { t } = useTranslation();
  const {
    currentHouseholdId,
    households,
    isLoading: householdLoading,
  } = useHousehold();
  const [monthsBack, setMonthsBack] = useState<StatisticsRange>(6);
  const statistics = useStatistics(currentHouseholdId, monthsBack);

  if (householdLoading) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <Loader2
          className="size-6 animate-spin text-accent"
          aria-hidden="true"
        />
      </div>
    );
  }

  if (!currentHouseholdId || households.length === 0) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-surface-subtle text-ink-secondary">
          <BarChart3 className="size-7" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-ink">
          {t('household.noHouseholdsTitle')}
        </h1>
        <p className="mt-2 max-w-md text-base text-ink-secondary">
          {t('household.noHouseholdsDescription')}
        </p>
      </section>
    );
  }

  if (statistics.isLoading && !statistics.data) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <Loader2
          className="size-6 animate-spin text-accent"
          aria-hidden="true"
        />
      </div>
    );
  }

  if (statistics.error) {
    return (
      <div
        role="alert"
        className="rounded-card border border-danger-border bg-danger-soft p-4 text-danger-text"
      >
        <p>{t('stats.loadError')}</p>
        <button
          type="button"
          onClick={() => void statistics.refetch()}
          className="mt-3 inline-flex min-h-11 items-center justify-center rounded-control border border-danger-border bg-surface px-4 text-sm font-semibold"
        >
          {t('common.retry')}
        </button>
      </div>
    );
  }

  const data = statistics.data;
  const monthlySpending = data?.monthly_spending ?? [];
  const categorySpending = data?.category_spending ?? [];
  const storeSpending = data?.store_spending ?? [];
  const topConsumed = data?.top_consumed ?? [];
  const topDiscarded = data?.top_discarded ?? [];
  const hasPurchaseData =
    monthlySpending.some((month) => month.total > 0) ||
    categorySpending.length > 0 ||
    storeSpending.length > 0;

  const currentMonth = monthlySpending.at(-1)?.total ?? 0;
  const averageMonthly = calculateAverageMonthlySpending(
    monthlySpending.map((month) => month.total),
  );
  const chartMaximum = Math.max(
    1,
    ...monthlySpending.map((month) => month.total),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-ink sm:text-2xl">
          {t('stats.title')}
        </h1>
        <div
          role="tablist"
          aria-label={t('stats.timeRangeLabel')}
          className="flex gap-1.5 rounded-control border border-line p-1"
        >
          {([3, 6, 12] as const).map((range) => (
            <button
              key={range}
              type="button"
              role="tab"
              aria-selected={monthsBack === range}
              onClick={() => setMonthsBack(range)}
              className={cn(
                'inline-flex min-h-11 min-w-11 items-center justify-center rounded-control px-3 text-sm font-semibold transition-colors duration-150',
                monthsBack === range
                  ? 'bg-accent-soft text-accent-text'
                  : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink',
              )}
            >
              {t('stats.timeRanges.months', { count: range })}
            </button>
          ))}
        </div>
      </div>

      {!hasPurchaseData ? (
        <section className="rounded-card border border-line bg-surface px-4 py-12 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-surface-subtle text-ink-secondary">
            <ReceiptText
              className="size-7"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>
          <h2 className="text-xl font-semibold text-ink">
            {t('stats.emptyPurchaseTitle')}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-base text-ink-secondary">
            {t('stats.emptyPurchaseDescription')}
          </p>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <section className="rounded-card border border-line bg-surface p-4">
              <p className="text-sm text-ink-secondary">
                {t('stats.totalSpentThisMonth')}
              </p>
              <p className="mt-1 text-2xl font-bold text-ink tabular-nums">
                {formatVnd(currentMonth)}
              </p>
            </section>
            <section className="rounded-card border border-line bg-surface p-4">
              <p className="text-sm text-ink-secondary">
                {t('stats.averageMonthlySpending')}
              </p>
              <p className="mt-1 text-2xl font-bold text-ink tabular-nums">
                {formatVnd(averageMonthly)}
              </p>
            </section>
          </div>

          <section
            aria-labelledby="monthly-spending-title"
            className="rounded-card border border-line bg-surface p-4"
          >
            <h2
              id="monthly-spending-title"
              className="text-base font-bold text-ink"
            >
              {t('stats.monthlySpending')}
            </h2>
            <div
              className="mt-5 flex h-52 items-end gap-2"
              role="img"
              aria-label={t('stats.monthlyChartLabel')}
            >
              {monthlySpending.map((month) => {
                const height = (month.total / chartMaximum) * 100;
                return (
                  <div
                    key={month.month}
                    className="flex min-w-0 flex-1 flex-col items-center justify-end"
                  >
                    <span className="mb-1 max-w-full truncate text-xs font-semibold text-ink tabular-nums">
                      {month.total > 0 ? formatVnd(month.total) : ''}
                    </span>
                    <div
                      className="w-full max-w-12 rounded-t-control bg-accent"
                      style={{
                        height: `${height}%`,
                        minHeight: month.total > 0 ? 4 : 0,
                      }}
                      aria-label={t('stats.monthValue', {
                        month: formatMonthLabel(month.month),
                        value: formatVnd(month.total),
                      })}
                    />
                    <span className="mt-2 text-xs text-ink-secondary tabular-nums">
                      {formatMonthLabel(month.month)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section
            aria-labelledby="category-spending-title"
            className="rounded-card border border-line bg-surface p-4"
          >
            <div className="flex items-center gap-2">
              <Tags className="size-5 text-accent" aria-hidden="true" />
              <h2
                id="category-spending-title"
                className="text-base font-bold text-ink"
              >
                {t('stats.categorySpending')}
              </h2>
            </div>
            {categorySpending.length === 0 ? (
              <p className="mt-4 text-sm text-ink-secondary">
                {t('stats.noCategoryData')}
              </p>
            ) : (
              <ol className="mt-4 space-y-4">
                {categorySpending.map((category, index) => {
                  const percentage =
                    category.percentage ||
                    calculatePercentage(
                      category.total,
                      categorySpending.reduce((sum, row) => sum + row.total, 0),
                    );
                  return (
                    <li key={category.category_id} className="space-y-2">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="min-w-0 truncate text-sm font-semibold text-ink">
                          <span className="mr-2 text-ink-muted tabular-nums">
                            {index + 1}.
                          </span>
                          {category.category_name}
                        </p>
                        <p className="shrink-0 text-sm font-bold text-ink tabular-nums">
                          {formatVnd(category.total)}
                        </p>
                      </div>
                      <div
                        className="h-2 overflow-hidden rounded-pill bg-surface-subtle"
                        role="progressbar"
                        aria-label={category.category_name}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percentage}
                      >
                        <div
                          className="h-full rounded-pill bg-accent"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section
            aria-labelledby="store-spending-title"
            className="rounded-card border border-line bg-surface p-4"
          >
            <div className="flex items-center gap-2">
              <Store className="size-5 text-accent" aria-hidden="true" />
              <h2
                id="store-spending-title"
                className="text-base font-bold text-ink"
              >
                {t('stats.storeSpending')}
              </h2>
            </div>
            {storeSpending.length === 0 ? (
              <p className="mt-4 text-sm text-ink-secondary">
                {t('stats.noStoreData')}
              </p>
            ) : (
              <ol className="mt-4 divide-y divide-line">
                {storeSpending.map((store, index) => (
                  <li
                    key={store.store_id}
                    className="flex min-h-14 items-center gap-3 py-2"
                  >
                    <span className="w-6 shrink-0 text-sm font-semibold text-ink-muted tabular-nums">
                      {index + 1}.
                    </span>
                    <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                      {store.store_name}
                    </p>
                    <p className="shrink-0 text-sm font-bold text-ink tabular-nums">
                      {formatVnd(store.total)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <div className="grid gap-3 lg:grid-cols-2">
            <section
              aria-labelledby="top-consumed-title"
              className="rounded-card border border-line bg-surface p-4"
            >
              <div className="flex items-center gap-2">
                <TrendingDown
                  className="size-5 text-accent"
                  aria-hidden="true"
                />
                <h2
                  id="top-consumed-title"
                  className="text-base font-bold text-ink"
                >
                  {t('stats.topConsumed')}
                </h2>
              </div>
              {topConsumed.length === 0 ? (
                <p className="mt-4 text-sm text-ink-secondary">
                  {t('stats.noUsageData')}
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {topConsumed.map((item) => (
                    <li
                      key={item.item_id}
                      className="flex min-h-11 items-center justify-between gap-3"
                    >
                      <span className="min-w-0 truncate text-sm font-semibold text-ink">
                        {item.item_name}
                      </span>
                      <span className="shrink-0 text-sm font-bold text-ink tabular-nums">
                        {item.total_quantity} {item.unit_label}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section
              aria-labelledby="top-discarded-title"
              className="rounded-card border border-line bg-surface p-4"
            >
              <div className="flex items-center gap-2">
                <Trash2
                  className="size-5 text-danger-text"
                  aria-hidden="true"
                />
                <h2
                  id="top-discarded-title"
                  className="text-base font-bold text-ink"
                >
                  {t('stats.topDiscarded')}
                </h2>
              </div>
              {topDiscarded.length === 0 ? (
                <p className="mt-4 text-sm text-ink-secondary">
                  {t('stats.noUsageData')}
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {topDiscarded.map((item) => (
                    <li
                      key={item.item_id}
                      className="flex min-h-11 items-center justify-between gap-3"
                    >
                      <span className="min-w-0 truncate text-sm font-semibold text-ink">
                        {item.item_name}
                      </span>
                      <span className="shrink-0 text-sm font-bold text-ink tabular-nums">
                        {item.total_quantity} {item.unit_label}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      <p className="rounded-card border border-line bg-surface-subtle px-4 py-3 text-sm text-ink-secondary">
        {t('stats.dataNote')}
      </p>
    </div>
  );
}
