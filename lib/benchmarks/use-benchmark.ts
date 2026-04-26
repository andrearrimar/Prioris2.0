/**
 * React Hook for fetching benchmark data
 *
 * Usage:
 * const { data, isLoading, error } = useBenchmark({
 *   type: 'live',
 *   industry: 'SaaS',
 *   companySize: '50-100',
 *   geography: 'Western Europe',
 * });
 */

'use client';

import { useQuery } from '@tanstack/react-query';

interface BenchmarkParams {
  type: 'live' | 'prototype';
  industry: string;
  companySize: string;
  geography: string;
  metricName?: string;
}

interface BenchmarkData {
  percentiles: {
    p25: number;
    p50: number;
    p75: number;
    p90: number;
  };
  sampleSize: number;
  dataSource: 'ai-generated' | 'community' | 'hybrid';
  collectedAt: string;
}

interface BenchmarkError {
  error: string;
  message: string;
  suggestion?: string;
}

async function fetchBenchmark(params: BenchmarkParams): Promise<BenchmarkData> {
  const { type, industry, companySize, geography, metricName = 'conversion_rate' } = params;

  const queryParams = new URLSearchParams({
    type,
    industry,
    company_size: companySize,
    geography,
    metric_name: metricName,
  });

  const response = await fetch(`/api/benchmarks?${queryParams.toString()}`);

  if (!response.ok) {
    const error: BenchmarkError = await response.json();
    throw new Error(error.message || 'Failed to fetch benchmark data');
  }

  return response.json();
}

export function useBenchmark(params: BenchmarkParams | null) {
  return useQuery({
    queryKey: ['benchmark', params],
    queryFn: () => {
      if (!params) {
        throw new Error('Benchmark params are required');
      }
      return fetchBenchmark(params);
    },
    enabled: !!params,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
    retry: 2,
  });
}
