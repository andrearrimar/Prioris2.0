/**
 * Benchmark Calculation Utilities
 *
 * Helper functions for comparing user metrics to benchmark data.
 * Uses band-based language instead of statistical percentile terminology.
 */

export interface Percentiles {
  p25: number;
  p50: number;
  p75: number;
  p90: number;
}

export type BenchmarkStatus = 'leader' | 'above-average' | 'on-par' | 'below-average' | 'at-risk';

export interface MarketPosition {
  status: BenchmarkStatus;
  statusLabel: string;           // e.g. "Market Leader"
  comparisonText: string;        // e.g. "Better than 82% of similar companies"
  betterThanPercent: number;     // 0–99 (used internally for "better than X%")
}

/**
 * Calculate the market position of a user's value within benchmark data.
 * Returns band-based labels — no "percentile" terminology exposed.
 */
export function calculatePercentile(
  userValue: number,
  percentiles: Percentiles
): MarketPosition {
  const { p25, p50, p75, p90 } = percentiles;

  if (userValue <= 0) {
    return {
      status: 'at-risk',
      statusLabel: 'At Risk',
      comparisonText: 'Below most similar companies',
      betterThanPercent: 0,
    };
  }

  // Calculate approximate "better than X%" via linear interpolation
  let betterThanPercent: number;

  if (userValue < p25) {
    betterThanPercent = Math.max(0, Math.round((userValue / p25) * 25));
  } else if (userValue < p50) {
    betterThanPercent = 25 + Math.round(((userValue - p25) / (p50 - p25)) * 25);
  } else if (userValue < p75) {
    betterThanPercent = 50 + Math.round(((userValue - p50) / (p75 - p50)) * 25);
  } else if (userValue < p90) {
    betterThanPercent = 75 + Math.round(((userValue - p75) / (p90 - p75)) * 15);
  } else {
    betterThanPercent = Math.min(99, 90 + Math.round(((userValue - p90) / p90) * 10));
  }

  // Map to bands
  let status: BenchmarkStatus;
  let statusLabel: string;

  if (betterThanPercent >= 90) {
    status = 'leader';
    statusLabel = 'Market Leader';
  } else if (betterThanPercent >= 75) {
    status = 'above-average';
    statusLabel = 'Above Average';
  } else if (betterThanPercent >= 50) {
    status = 'on-par';
    statusLabel = 'On Par';
  } else if (betterThanPercent >= 25) {
    status = 'below-average';
    statusLabel = 'Below Average';
  } else {
    status = 'at-risk';
    statusLabel = 'At Risk';
  }

  const comparisonText = `Better than ${betterThanPercent}% of similar companies`;

  return {
    status,
    statusLabel,
    comparisonText,
    betterThanPercent,
  };
}

/**
 * Get status color classes for UI styling
 */
export function getStatusColor(status: BenchmarkStatus): {
  bg: string;
  text: string;
  border: string;
  dot: string;
} {
  switch (status) {
    case 'leader':
      return { bg: 'bg-success/10', text: 'text-success', border: 'border-success/30', dot: 'bg-success' };
    case 'above-average':
      return { bg: 'bg-success/10', text: 'text-success', border: 'border-success/30', dot: 'bg-success/70' };
    case 'on-par':
      return { bg: 'bg-stable/10', text: 'text-stable', border: 'border-stable/30', dot: 'bg-stable' };
    case 'below-average':
      return { bg: 'bg-warning/10', text: 'text-warning', border: 'border-warning/30', dot: 'bg-warning' };
    case 'at-risk':
      return { bg: 'bg-destructive/10', text: 'text-destructive', border: 'border-destructive/30', dot: 'bg-destructive' };
  }
}

/**
 * Get data source label for display
 */
export function getDataSourceLabel(
  dataSource: 'ai-generated' | 'community' | 'hybrid',
  sampleSize?: number
): string {
  switch (dataSource) {
    case 'ai-generated':
      return 'AI Market Estimate — based on public industry data';
    case 'community':
      return `Based on ${sampleSize || 'N'} anonymous companies`;
    case 'hybrid':
      return `Based on ${sampleSize || 'N'} companies + AI estimates`;
  }
}

/**
 * Calculate gap from median
 */
export function calculateGapFromMedian(
  userValue: number,
  median: number
): { gap: number; gapText: string } {
  const gap = userValue - median;
  const gapText = gap >= 0
    ? `+${gap.toFixed(1)}pts from median`
    : `${gap.toFixed(1)}pts from median`;

  return { gap, gapText };
}

/**
 * Format metric value for display
 */
export function formatMetricValue(value: number, metricName: string): string {
  switch (metricName) {
    case 'conversion_rate':
    case 'activation_rate':
    case 'retention_rate':
      return `${value.toFixed(1)}%`;
    case 'time_to_convert':
      return `${Math.round(value)}s`;
    case 'avg_steps_to_complete':
      return `${value.toFixed(1)} steps`;
    default:
      return value.toFixed(1);
  }
}
