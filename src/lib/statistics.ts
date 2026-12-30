export function calculatePercentage(total: number, grandTotal: number) {
  if (!Number.isFinite(total) || !Number.isFinite(grandTotal)) return 0;
  if (total <= 0 || grandTotal <= 0) return 0;
  return Math.round((total / grandTotal) * 1000) / 10;
}

export function formatVnd(amount: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatMonthLabel(month: string) {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return month;
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return month;
  return new Intl.DateTimeFormat('vi-VN', { month: 'short' })
    .format(new Date(Number(match[1]), monthIndex, 1))
    .replace('.', '');
}

export function calculateAverageMonthlySpending(
  monthlyTotals: number[],
) {
  if (monthlyTotals.length === 0) return 0;
  const sum = monthlyTotals.reduce(
    (total, monthTotal) =>
      total + (Number.isFinite(monthTotal) ? monthTotal : 0),
    0,
  );
  return sum / monthlyTotals.length;
}
