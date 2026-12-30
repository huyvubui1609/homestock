import { describe, expect, it } from 'vitest';
import {
  calculateAverageMonthlySpending,
  calculatePercentage,
  formatMonthLabel,
  formatVnd,
} from '@/lib/statistics';

describe('statistics helpers', () => {
  it('calculates percentages safely', () => {
    expect(calculatePercentage(25, 100)).toBe(25);
    expect(calculatePercentage(1, 3)).toBe(33.3);
    expect(calculatePercentage(10, 0)).toBe(0);
  });

  it('formats VND without decimal places', () => {
    expect(formatVnd(125000)).toContain('125');
    expect(formatVnd(125000)).toContain('₫');
  });

  it('formats month labels for chart axes', () => {
    expect(formatMonthLabel('2026-12')).toContain('12');
    expect(formatMonthLabel('invalid')).toBe('invalid');
  });

  it('calculates average monthly spending', () => {
    expect(calculateAverageMonthlySpending([100000, 200000, 300000])).toBe(
      200000,
    );
    expect(calculateAverageMonthlySpending([])).toBe(0);
  });
});
