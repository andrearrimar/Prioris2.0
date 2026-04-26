/**
 * Benchmark Service
 *
 * Provides benchmark data with intelligent caching:
 * 1. Check cache for this segment (TTL: 7 days)
 * 2. If not found, generate with AI
 * 3. Store in cache for reuse
 *
 * Cache TTL: 7 days — market baselines are stable; no need for daily refresh.
 */

import { db } from '@/lib/db';
import { benchmarkData } from '@/lib/db/schema';
import { and, eq, gte, isNull } from 'drizzle-orm';
import type { StepClassification } from '@/lib/ai/claude';
import { getClaudeClient, AI_CONFIG } from '@/lib/ai/claude';
import {
  buildBenchmarkGenerationPrompt,
  parseBenchmarkResponse,
  type BenchmarkContext,
  type GeneratedBenchmark,
} from '@/lib/ai/prompts/benchmark-generation';

// =============================================================================
// TYPES
// =============================================================================

export interface BenchmarkResult {
  percentiles: {
    p25: number;
    p50: number;
    p75: number;
    p90: number;
  };
  insights: {
    marketContext: string;
    topPerformers: string;
    improvementPotential: string;
  };
  sampleSize: number;
  dataSource: 'ai-generated' | 'community' | 'hybrid';
  confidence: 'high' | 'medium' | 'low';
  generatedAt: Date;
  cached: boolean;
}

export interface BenchmarkSegment {
  journeySubtype: 'onboarding' | 'checkout' | 'activation' | 'retention' | 'referral' | 'upgrade' | 'other';
  industry: string;
  platformType: 'mobile_app' | 'mobile_web' | 'tablet' | 'desktop';
  geography: string;
  journeyCategory?: string;
}

export interface StepBenchmarkResult {
  step: number;
  stepType: string;
  stepLabel: string;
  percentiles: {
    p25: number;
    p50: number;
    p75: number;
    p90: number;
  };
  insights: {
    marketContext: string;
    topPerformers: string;
    improvementPotential: string;
  };
  confidence: 'high' | 'medium' | 'low';
  dataSource: 'ai-generated' | 'community' | 'hybrid';
  cached: boolean;
}

// =============================================================================
// CACHE HELPERS
// =============================================================================

/**
 * Returns the cutoff date for cache validity (7-day TTL).
 * Market baselines are stable — no need to regenerate daily.
 */
function getCacheCutoff(): Date {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  return cutoff;
}

// =============================================================================
// MAIN SERVICE
// =============================================================================

/**
 * Get or generate benchmark for a segment
 *
 * Flow:
 * 1. Check cache for today's benchmark
 * 2. If found and valid, return cached data
 * 3. If not found, generate with AI
 * 4. Store generated benchmark in cache
 * 5. Return benchmark data
 */
export async function getOrGenerateBenchmark(
  segment: BenchmarkSegment,
  userConversionRate?: number
): Promise<BenchmarkResult | null> {
  const { journeySubtype, industry, platformType, geography, journeyCategory = 'general' } = segment;

  console.log('[Benchmark] Checking cache for segment:', { journeySubtype, industry, platformType, geography });

  try {
    // 1. Check cache (7-day TTL, journey-level only — stepType IS NULL)
    const cacheCutoff = getCacheCutoff();

    const cached = await db
      .select()
      .from(benchmarkData)
      .where(
        and(
          eq(benchmarkData.journeySubtype, journeySubtype),
          eq(benchmarkData.industry, industry),
          eq(benchmarkData.platformType, platformType),
          eq(benchmarkData.geography, geography),
          eq(benchmarkData.metricName, 'conversion_rate'),
          isNull(benchmarkData.stepType),
          gte(benchmarkData.collectedAt, cacheCutoff)
        )
      )
      .limit(1);

    // 2. Return cached data if valid
    if (cached.length > 0) {
      const cachedData = cached[0];
      console.log('[Benchmark] Cache HIT - returning cached benchmark');

      // Parse insights from percentiles JSON if stored there, or use defaults
      const percentiles = cachedData.percentiles as {
        p25: number;
        p50: number;
        p75: number;
        p90: number;
        insights?: GeneratedBenchmark['insights'];
        confidence?: GeneratedBenchmark['confidence'];
      };

      return {
        percentiles: {
          p25: percentiles.p25,
          p50: percentiles.p50,
          p75: percentiles.p75,
          p90: percentiles.p90,
        },
        insights: percentiles.insights || {
          marketContext: `Benchmark data for ${industry} companies in ${geography}.`,
          topPerformers: 'Top performers achieve significantly higher conversion rates.',
          improvementPotential: 'There is potential for improvement based on industry standards.',
        },
        sampleSize: cachedData.sampleSize,
        dataSource: 'ai-generated',
        confidence: percentiles.confidence || 'medium',
        generatedAt: cachedData.collectedAt,
        cached: true,
      };
    }

    console.log('[Benchmark] Cache MISS - generating with AI');

    // 3. Generate benchmark with AI
    const generated = await generateBenchmarkWithAI({
      journeyType: 'live',
      journeyCategory: journeyCategory ?? journeySubtype,
      industry,
      companySize: platformType,
      geography,
      userConversionRate,
    });

    if (!generated) {
      console.error('[Benchmark] AI generation failed');
      return null;
    }

    // 4. Store in cache
    await db.insert(benchmarkData).values({
      journeySubtype,
      industry,
      platformType,
      geography,
      metricName: 'conversion_rate',
      percentiles: {
        ...generated.percentiles,
        insights: generated.insights,
        confidence: generated.confidence,
      },
      sampleSize: 0,
      collectedAt: new Date(),
    });

    console.log('[Benchmark] Stored new benchmark in cache');

    // 5. Return generated benchmark
    return {
      percentiles: generated.percentiles,
      insights: generated.insights,
      sampleSize: 0,
      dataSource: 'ai-generated',
      confidence: generated.confidence,
      generatedAt: new Date(),
      cached: false,
    };
  } catch (error) {
    console.error('[Benchmark] Error in getOrGenerateBenchmark:', error);
    return null;
  }
}

/**
 * Generate benchmark using Claude AI
 */
async function generateBenchmarkWithAI(context: BenchmarkContext): Promise<GeneratedBenchmark | null> {
  try {
    const client = getClaudeClient();
    const prompt = buildBenchmarkGenerationPrompt(context);

    console.log('[Benchmark] Calling Claude for benchmark generation');

    const response = await client.messages.create({
      model: AI_CONFIG.model,
      max_tokens: 1024,
      temperature: 0.3, // Lower temperature for more consistent benchmarks
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    const textContent = response.content.find((c) => c.type === 'text');
    if (!textContent || textContent.type !== 'text') {
      console.error('[Benchmark] No text response from Claude');
      return null;
    }

    const benchmark = parseBenchmarkResponse(textContent.text);

    if (benchmark) {
      console.log('[Benchmark] Successfully generated benchmark:', {
        p50: benchmark.percentiles.p50,
        confidence: benchmark.confidence,
      });
    }

    return benchmark;
  } catch (error) {
    console.error('[Benchmark] AI generation error:', error);
    return null;
  }
}

/**
 * Get or generate benchmarks for individual steps in a journey.
 *
 * - Only runs for live journeys with conversionRate data
 * - Deduplicates: steps sharing the same stepType share one AI call
 * - Non-blocking: failures return empty array (never throw)
 */
export async function getOrGenerateStepBenchmarks(
  stepClassifications: StepClassification[],
  steps: Array<{ stepOrder: number; conversionRate?: number }>,
  segment: { journeySubtype: BenchmarkSegment['journeySubtype']; industry: string; platformType: BenchmarkSegment['platformType']; geography: string }
): Promise<StepBenchmarkResult[]> {
  const stepsWithRates = steps.filter(s => s.conversionRate !== undefined && s.conversionRate !== null);
  if (stepsWithRates.length === 0) return [];

  const results: StepBenchmarkResult[] = [];
  const cacheCutoff = getCacheCutoff();

  // Deduplicate by stepType — one AI call per unique type
  const typeMap = new Map<string, StepClassification>();
  for (const sc of stepClassifications) {
    const step = stepsWithRates.find(s => s.stepOrder === sc.step);
    if (step && !typeMap.has(sc.type)) {
      typeMap.set(sc.type, sc);
    }
  }

  // Fetch/generate benchmark for each unique step type
  await Promise.all(
    Array.from(typeMap.entries()).map(async ([stepType, sc]) => {
      try {
        const cached = await db
          .select()
          .from(benchmarkData)
          .where(
            and(
              eq(benchmarkData.stepType, stepType),
              eq(benchmarkData.journeySubtype, segment.journeySubtype),
              eq(benchmarkData.industry, segment.industry),
              eq(benchmarkData.platformType, segment.platformType),
              eq(benchmarkData.geography, segment.geography),
              eq(benchmarkData.metricName, 'conversion_rate'),
              gte(benchmarkData.collectedAt, cacheCutoff)
            )
          )
          .limit(1);

        let percentiles: StepBenchmarkResult['percentiles'];
        let insights: StepBenchmarkResult['insights'];
        let confidence: StepBenchmarkResult['confidence'];
        let wasCached: boolean;

        if (cached.length > 0) {
          const data = cached[0].percentiles as {
            p25: number; p50: number; p75: number; p90: number;
            insights?: StepBenchmarkResult['insights'];
            confidence?: StepBenchmarkResult['confidence'];
          };
          percentiles = { p25: data.p25, p50: data.p50, p75: data.p75, p90: data.p90 };
          insights = data.insights || {
            marketContext: `Market estimate for ${sc.label} steps.`,
            topPerformers: 'Top performers achieve significantly higher rates.',
            improvementPotential: 'There is potential for improvement.',
          };
          confidence = data.confidence || 'medium';
          wasCached = true;
        } else {
          // Generate with AI
          const userRate = stepsWithRates.find(
            s => stepClassifications.find(c => c.step === s.stepOrder && c.type === stepType)
          )?.conversionRate;

          const generated = await generateBenchmarkWithAI({
            journeyType: 'live',
            journeyCategory: stepType,
            industry: segment.industry,
            companySize: segment.platformType,
            geography: segment.geography,
            stepType,
            stepLabel: sc.label,
            userConversionRate: userRate,
          });

          if (!generated) return;

          percentiles = generated.percentiles;
          insights = generated.insights;
          confidence = generated.confidence;
          wasCached = false;

          // Cache it
          await db.insert(benchmarkData).values({
            journeySubtype: segment.journeySubtype,
            industry: segment.industry,
            platformType: segment.platformType,
            geography: segment.geography,
            metricName: 'conversion_rate',
            stepType,
            percentiles: { ...percentiles, insights, confidence },
            sampleSize: 0,
            collectedAt: new Date(),
          });
        }

        // Add result for every step that has this type
        for (const step of stepsWithRates) {
          const classification = stepClassifications.find(c => c.step === step.stepOrder && c.type === stepType);
          if (classification) {
            results.push({
              step: step.stepOrder,
              stepType,
              stepLabel: sc.label,
              percentiles,
              insights,
              confidence,
              dataSource: 'ai-generated',
              cached: wasCached,
            });
          }
        }
      } catch (err) {
        console.error(`[StepBenchmark] Failed for stepType=${stepType}:`, err);
        // Non-fatal — continue with other steps
      }
    })
  );

  return results;
}

/**
 * Invalidate cached benchmarks for a segment (for testing/admin)
 */
export async function invalidateBenchmarkCache(segment: Partial<BenchmarkSegment>): Promise<number> {
  const conditions = [];

  if (segment.journeySubtype) {
    conditions.push(eq(benchmarkData.journeySubtype, segment.journeySubtype));
  }
  if (segment.industry) {
    conditions.push(eq(benchmarkData.industry, segment.industry));
  }
  if (segment.platformType) {
    conditions.push(eq(benchmarkData.platformType, segment.platformType));
  }
  if (segment.geography) {
    conditions.push(eq(benchmarkData.geography, segment.geography));
  }

  if (conditions.length === 0) {
    return 0;
  }

  const result = await db.delete(benchmarkData).where(and(...conditions));

  return result.rowCount || 0;
}

/**
 * Detect journey category from journey name and analysis
 */
export function detectJourneyCategory(journeyName: string): string {
  const name = journeyName.toLowerCase();

  if (name.includes('checkout') || name.includes('cart') || name.includes('payment')) {
    return 'checkout';
  }
  if (name.includes('onboard') || name.includes('setup') || name.includes('welcome')) {
    return 'onboarding';
  }
  if (name.includes('signup') || name.includes('sign up') || name.includes('register')) {
    return 'signup';
  }
  if (name.includes('login') || name.includes('sign in')) {
    return 'login';
  }
  if (name.includes('pricing') || name.includes('plan') || name.includes('upgrade')) {
    return 'pricing';
  }
  if (name.includes('landing') || name.includes('home')) {
    return 'landing';
  }
  if (name.includes('form') || name.includes('contact') || name.includes('lead')) {
    return 'lead-capture';
  }

  return 'general';
}
