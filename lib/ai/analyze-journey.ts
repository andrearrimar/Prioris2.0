import sharp from 'sharp';
import { getClaudeClient, calculateCost, AI_CONFIG } from './claude';
import type { AnalysisResult, FrictionPoint, Recommendation, StepClassification } from './claude';
import { SYSTEM_PROMPT } from './prompts/system-prompt';
import { buildFrictionAnalysisPrompt } from './prompts/friction-analysis';
import { buildRecommendationsPrompt } from './prompts/recommendations';
import { generateMockAnalysis } from './mock-analysis';
import {
  getOrGenerateBenchmark,
  getOrGenerateStepBenchmarks,
  detectJourneyCategory,
  type BenchmarkResult,
  type StepBenchmarkResult,
} from '@/lib/benchmarks/benchmark-service';

// =============================================================================
// TYPES
// =============================================================================

export interface JourneyStep {
  stepOrder: number;
  screenshotUrl: string;
  conversionRate?: number;
}

export interface AnalyzeJourneyParams {
  journeyId: string;
  journeyName: string;
  journeyType: 'prototype' | 'live';
  journeySubtype?: 'onboarding' | 'checkout' | 'activation' | 'retention' | 'referral' | 'upgrade' | 'other';
  platformType?: 'mobile_app' | 'mobile_web' | 'tablet' | 'desktop';
  steps: JourneyStep[];
  companyContext?: {
    industry?: string;
    geography?: string;
    outcomes?: string[];
    keyResults?: string[];
  };
}

export interface AnalyzeJourneyResult {
  analysis: AnalysisResult;
  benchmark: BenchmarkResult | null;
  stepBenchmarks: StepBenchmarkResult[];
  stepClassifications: StepClassification[];
  metadata: {
    aiModel: string;
    aiTokensInput: number;
    aiTokensOutput: number;
    aiCostUsd: number;
    processingTimeMs: number;
  };
}

// =============================================================================
// IMAGE PROCESSING
// =============================================================================

/**
 * Fetch and compress image for Claude Vision API
 * Max recommended size: 5MB, we'll target ~200KB per image
 */
async function fetchAndCompressImage(url: string): Promise<string> {
  try {
    // Fetch the image with timeout to avoid hanging on slow sources
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Compress and resize if needed
    const compressed = await sharp(buffer)
      .resize(1200, null, {
        withoutEnlargement: true,
        fit: 'inside',
      })
      .jpeg({ quality: 85 })
      .toBuffer();

    // Convert to base64
    return compressed.toString('base64');
  } catch (error) {
    console.error('Error processing image:', url, error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (message.includes('The operation was aborted') || message.includes('aborted')) {
      throw new Error('Failed to process screenshot: Image fetch timeout');
    }
    throw new Error(`Failed to process screenshot: ${message}`);
  }
}

// =============================================================================
// CLAUDE API CALLS
// =============================================================================

/**
 * Step 1: Analyze friction points across all journey steps
 */
async function analyzeFrictionPoints(params: AnalyzeJourneyParams): Promise<{
  frictionPoints: FrictionPoint[];
  heuristicScores: import('./claude').HeuristicScores;
  stepClassifications: StepClassification[];
  inputTokens: number;
  outputTokens: number;
}> {
  const client = getClaudeClient();

  // Build image content for Claude - process sequentially to prevent memory spike
  // Processing 20x 10MB images concurrently could cause 200MB+ memory spike
  const imageContent = [];
  for (const step of params.steps) {
    const base64 = await fetchAndCompressImage(step.screenshotUrl);
    imageContent.push({
      type: 'image' as const,
      source: {
        type: 'base64' as const,
        media_type: 'image/jpeg' as const,
        data: base64,
      },
    });
  }

  // Build the prompt
  const prompt = buildFrictionAnalysisPrompt({
    journeyName: params.journeyName,
    journeyType: params.journeyType,
    stepCount: params.steps.length,
    hasConversionRates: params.steps.some(s => s.conversionRate !== undefined),
    companyContext: params.companyContext,
  });

  // Call Claude API
  const response = await client.messages.create({
    model: AI_CONFIG.model,
    max_tokens: AI_CONFIG.maxTokens,
    temperature: AI_CONFIG.temperature,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          ...imageContent,
          {
            type: 'text',
            text: prompt,
          },
        ],
      },
    ],
  });

  // Parse response
  const textContent = response.content.find(c => c.type === 'text');
  if (!textContent || textContent.type !== 'text') {
    throw new Error('No text response from Claude');
  }

  let frictionData: {
    frictionPoints: FrictionPoint[];
    heuristicScores: import('./claude').HeuristicScores;
    stepClassifications?: StepClassification[];
  };
  try {
    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch = textContent.text.match(/```json\s*([\s\S]*?)\s*```/) ||
                      textContent.text.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }

    const jsonText = jsonMatch[1] || jsonMatch[0];
    frictionData = JSON.parse(jsonText);
  } catch (error) {
    console.error('Failed to parse friction analysis response:', textContent.text.substring(0, 1000));
    throw new Error('Invalid JSON response from Claude for friction analysis');
  }

  return {
    frictionPoints: frictionData.frictionPoints,
    heuristicScores: frictionData.heuristicScores,
    stepClassifications: frictionData.stepClassifications ?? [],
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
  };
}

/**
 * Step 2: Generate recommendations based on friction points
 */
async function generateRecommendations(
  params: AnalyzeJourneyParams,
  frictionPoints: FrictionPoint[]
): Promise<{
  recommendations: Recommendation[];
  summary: string;
  inputTokens: number;
  outputTokens: number;
}> {
  const client = getClaudeClient();

  const prompt = buildRecommendationsPrompt({
    journeyName: params.journeyName,
    journeyType: params.journeyType,
    frictionPoints,
    companyContext: params.companyContext,
  });

  const response = await client.messages.create({
    model: AI_CONFIG.model,
    max_tokens: AI_CONFIG.maxTokens,
    temperature: AI_CONFIG.temperature,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
  });

  const textContent = response.content.find(c => c.type === 'text');
  if (!textContent || textContent.type !== 'text') {
    throw new Error('No text response from Claude');
  }

  let recoData: { recommendations: Recommendation[]; summary: string };
  try {
    const jsonMatch = textContent.text.match(/```json\s*([\s\S]*?)\s*```/) ||
                      textContent.text.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }

    const jsonText = jsonMatch[1] || jsonMatch[0];
    recoData = JSON.parse(jsonText);
  } catch (error) {
    console.error('Failed to parse recommendations response:', textContent.text.substring(0, 1000));
    throw new Error('Invalid JSON response from Claude for recommendations');
  }

  return {
    recommendations: recoData.recommendations,
    summary: recoData.summary,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
  };
}

// =============================================================================
// MAIN ORCHESTRATOR
// =============================================================================

/**
 * Check if mock AI mode is enabled
 */
function useMockAI(): boolean {
  return process.env.USE_MOCK_AI === 'true';
}

/**
 * Analyze a complete user journey using Claude Vision API
 *
 * This is the main entry point for AI analysis. It:
 * 1. Fetches and compresses all screenshot images
 * 2. Calls Claude to identify friction points
 * 3. Calls Claude again to generate recommendations
 * 4. Tracks token usage and costs
 * 5. Returns structured analysis results
 *
 * Set USE_MOCK_AI=true in .env.local to use mock data instead of real AI.
 */
export async function analyzeJourney(
  params: AnalyzeJourneyParams
): Promise<AnalyzeJourneyResult> {
  // Check if mock mode is enabled
  if (useMockAI()) {
    console.log(`[AI Analysis] Mock mode enabled - returning simulated analysis`);
    // Add a small delay to simulate processing time
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));
    return generateMockAnalysis(params);
  }

  const startTime = Date.now();

  try {
    // Step 1: Analyze friction points
    console.log(`[AI Analysis] Starting friction analysis for journey: ${params.journeyId}`);
    const frictionResult = await analyzeFrictionPoints(params);
    console.log(`[AI Analysis] Found ${frictionResult.frictionPoints.length} friction points`);

    // Step 2: Generate recommendations
    console.log(`[AI Analysis] Generating recommendations...`);
    const recoResult = await generateRecommendations(params, frictionResult.frictionPoints);
    console.log(`[AI Analysis] Generated ${recoResult.recommendations.length} recommendations`);

    // Step 3: Get or generate benchmarks (overall + per-step)
    let benchmark: BenchmarkResult | null = null;
    let stepBenchmarks: StepBenchmarkResult[] = [];

    if (params.companyContext?.industry && params.companyContext?.geography) {
      console.log(`[AI Analysis] Fetching/generating benchmarks...`);
      const ctx = {
        journeySubtype: params.journeySubtype ?? 'other',
        industry: params.companyContext.industry,
        platformType: params.platformType ?? 'desktop',
        geography: params.companyContext.geography,
      };

      // Overall funnel benchmark (product of all step rates)
      const stepsWithRates = params.steps.filter(s => s.conversionRate !== undefined);
      const overallConversionRate = stepsWithRates.length > 0
        ? stepsWithRates.reduce((product, s) => product * ((s.conversionRate || 100) / 100), 1) * 100
        : undefined;

      // Run overall + step benchmarks in parallel (non-blocking)
      [benchmark, stepBenchmarks] = await Promise.all([
        getOrGenerateBenchmark(
          { ...ctx, journeyCategory: detectJourneyCategory(params.journeyName) },
          overallConversionRate
        ),
        params.journeyType === 'live' && params.journeySubtype
          ? getOrGenerateStepBenchmarks(
              frictionResult.stepClassifications,
              params.steps,
              ctx
            )
          : Promise.resolve([]),
      ]);

      if (benchmark) {
        console.log(`[AI Analysis] Overall benchmark ${benchmark.cached ? 'from cache' : 'generated'}: p50=${benchmark.percentiles.p50}%`);
      }
      console.log(`[AI Analysis] Step benchmarks: ${stepBenchmarks.length} generated`);
    } else {
      console.log(`[AI Analysis] Skipping benchmarks - missing company context`);
    }

    // Calculate total token usage and cost
    const totalInputTokens = frictionResult.inputTokens + recoResult.inputTokens;
    const totalOutputTokens = frictionResult.outputTokens + recoResult.outputTokens;
    const cost = calculateCost({
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
    });

    const processingTimeMs = Date.now() - startTime;

    console.log(`[AI Analysis] Complete in ${processingTimeMs}ms`);
    console.log(`[AI Analysis] Tokens: ${totalInputTokens} in / ${totalOutputTokens} out`);
    console.log(`[AI Analysis] Cost: $${cost.costUsd.toFixed(4)}`);

    return {
      analysis: {
        frictionPoints: frictionResult.frictionPoints,
        recommendations: recoResult.recommendations,
        summary: recoResult.summary,
        heuristicScores: frictionResult.heuristicScores,
      },
      benchmark,
      stepBenchmarks,
      stepClassifications: frictionResult.stepClassifications,
      metadata: {
        aiModel: AI_CONFIG.model,
        aiTokensInput: totalInputTokens,
        aiTokensOutput: totalOutputTokens,
        aiCostUsd: parseFloat(cost.costUsd.toFixed(4)),
        processingTimeMs,
      },
    };
  } catch (error) {
    const processingTimeMs = Date.now() - startTime;
    console.error('[AI Analysis] Error:', error);

    // Re-throw with metadata
    throw {
      error: error instanceof Error ? error.message : 'Unknown error during analysis',
      processingTimeMs,
    };
  }
}
