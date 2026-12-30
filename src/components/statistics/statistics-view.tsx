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
  const { currentHouseholdId, households, isLoading: householdLoading } =
    useHousehold();
  const [monthsBack, setMonthsBack] = useState<StatisticsRange>(6);
  const statistics = useStatistics(currentHouseholdId, monthsBack);

  if (householdLoading) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <Loader2 className="text-accent size-6 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  if (!currentHouseholdId || households.length === 0) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center">
        <div className="bg-surface-subtle text-ink-secondary mb-4 flex size-14 items-center justify-center rounded-full">
          <BarChart3 className="size-7" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <h1 className="text-ink text-xl font-bold">{t('household.noHouseholdsTitle')}</h1>
        <p className="text-ink-secondary mt-2 max-w-md text-base">
          {t('household.noHouseholdsDescription')}
        </p>
      </section>
    );
  }

  if (statistics.isLoading && !statistics.data) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <Loader2 className="text-accent size-6 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  if (statistics.error) {
    return (
      <div
        role="alert"
        className="border-danger-border bg-danger-soft text-danger-text rounded-card border p-4"
      >
        <p>{t('stats.loadError')}</p>
        <button
          type="button"
          onClick={() => void statistics.refetch()}
          className="border-danger-border mt-3 inline-flex min-h-11 items-center justify-center rounded-control border bg-surface px-4 text-sm font-semibold"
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
        <h1 className="text-ink text-xl font-bold sm:text-2xl">
          {t('stats.title')}
        </h1>
        <div
          role="tablist"
          aria-label={t('stats.timeRangeLabel')}
          className="border-line flex gap-1.5 rounded-control border p-1"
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
        <section className="border-line bg-surface rounded-card border px-4 py-12 text-center">
          <div className="bg-surface-subtle text-ink-secondary mx-auto mb-4 flex size-14 items-center justify-center rounded-full">
            <ReceiptText className="size-7" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="text-ink text-xl font-semibold">
            {t('stats.emptyPurchaseTitle')}
          </h2>
          <p className="text-ink-secondary mx-auto mt-2 max-w-md text-base">
            {t('stats.emptyPurchaseDescription')}
          </p>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <section className="rounded-card border border-line bg-surface p-4">
              <p className="text-ink-secondary text-sm">
                {t('stats.totalSpentThisMonth')}
              </p>
              <p className="text-ink mt-1 text-2xl font-bold tabular-nums">
                {formatVnd(currentMonth)}
              </p>
            </section>
            <section className="rounded-card border border-line bg-surface p-4">
              <p className="text-ink-secondary text-sm">
                {t('stats.averageMonthlySpending')}
              </p>
              <p className="text-ink mt-1 text-2xl font-bold tabular-nums">
                {formatVnd(averageMonthly)}
              </p>
            </section>
          </div>

          <section
            aria-labelledby="monthly-spending-title"
            className="rounded-card border border-line bg-surface p-4"
          >
            <h2 id="monthly-spending-title" className="text-ink text-base font-bold">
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
                    <span className="text-ink mb-1 max-w-full truncate text-xs font-semibold tabular-nums">
                      {month.total > 0 ? formatVnd(month.total) : ''}
                    </span>
                    <div
                      className="bg-accent w-full max-w-12 rounded-t-control"
                      style={{ height: `${height}%`, minHeight: month.total > 0 ? 4 : 0 }}
                      aria-label={t('stats.monthValue', {
                        month: formatMonthLabel(month.month),
                        value: formatVnd(month.total),
                      })}
                    />
                    <span className="text-ink-secondary mt-2 text-xs tabular-nums">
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
              <Tags className="text-accent size-5" aria-hidden="true" />
              <h2 id="category-spending-title" className="text-ink text-base font-bold">
                {t('stats.categorySpending')}
              </h2>
            </div>
            {categorySpending.length === 0 ? (
              <p className="text-ink-secondary mt-4 text-sm">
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
                        <p className="text-ink min-w-0 truncate text-sm font-semibold">
                          <span className="text-ink-muted mr-2 tabular-nums">
                            {index + 1}.
                          </span>
                          {category.category_name}
                        </p>
                        <p className="text-ink shrink-0 text-sm font-bold tabular-nums">
                          {formatVnd(category.total)}
                        </p>
                      </div>
                      <div
                        className="bg-surface-subtle h-2 overflow-hidden rounded-pill"
                        role="progressbar"
                        aria-label={category.category_name}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percentage}
                      >
                        <div
                          className="bg-accent h-full rounded-pill"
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
              <Store className="text-accent size-5" aria-hidden="true" />
              <h2 id="store-spending-title" className="text-ink text-base font-bold">
                {t('stats.storeSpending')}
              </h2>
            </div>
            {storeSpending.length === 0 ? (
              <p className="text-ink-secondary mt-4 text-sm">
                {t('stats.noStoreData')}
              </p>
            ) : (
              <ol className="mt-4 divide-y divide-line">
                {storeSpending.map((store, index) => (
                  <li key={store.store_id} className="flex min-h-14 items-center gap-3 py-2">
                    <span className="text-ink-muted w-6 shrink-0 text-sm font-semibold tabular-nums">
                      {index + 1}.
                    </span>
                    <p className="text-ink min-w-0 flex-1 truncate text-sm font-semibold">
                      {store.store_name}
                    </p>
                    <p className="text-ink shrink-0 text-sm font-bold tabular-nums">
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
                <TrendingDown className="text-accent size-5" aria-hidden="true" />
                <h2 id="top-consumed-title" className="text-ink text-base font-bold">
                  {t('stats.topConsumed')}
                </h2>
              </div>
              {topConsumed.length === 0 ? (
                <p className="text-ink-secondary mt-4 text-sm">
                  {t('stats.noUsageData')}
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {topConsumed.map((item) => (
                    <li key={item.item_id} className="flex min-h-11 items-center justify-between gap-3">
                      <span className="text-ink min-w-0 truncate text-sm font-semibold">
                        {item.item_name}
                      </span>
                      <span className="text-ink shrink-0 text-sm font-bold tabular-nums">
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
                <Trash2 className="text-danger-text size-5" aria-hidden="true" />
                <h2 id="top-discarded-title" className="text-ink text-base font-bold">
                  {t('stats.topDiscarded')}
                </h2>
              </div>
              {topDiscarded.length === 0 ? (
                <p className="text-ink-secondary mt-4 text-sm">
                  {t('stats.noUsageData')}
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {topDiscarded.map((item) => (
                    <li key={item.item_id} className="flex min-h-11 items-center justify-between gap-3">
                      <span className="text-ink min-w-0 truncate text-sm font-semibold">
                        {item.item_name}
                      </span>
                      <span className="text-ink shrink-0 text-sm font-bold tabular-nums">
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

      <p className="border-line bg-surface-subtle text-ink-secondary rounded-card border px-4 py-3 text-sm">
        {t('stats.dataNote')}
      </p>
    </div>
  );
}
