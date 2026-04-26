import Anthropic from '@anthropic-ai/sdk';

// =============================================================================
// CONFIGURATION
// =============================================================================

export const AI_CONFIG = {
  model: 'claude-sonnet-4-20250514' as const,
  maxTokens: 2048,
  temperature: 0.4,

  // Cost per 1M tokens (USD) - Claude Sonnet 4 pricing
  costs: {
    input: 3.00,  // $3 per 1M input tokens
    output: 15.00, // $15 per 1M output tokens
  },

  // Timeouts
  timeout: 120000, // 2 minutes for analysis

  // Retry configuration
  retry: {
    maxRetries: 2,
    initialDelay: 1000,
    maxDelay: 5000,
  },
} as const;

// =============================================================================
// CLIENT SINGLETON
// =============================================================================

let claudeClient: Anthropic | null = null;

export function getClaudeClient(): Anthropic {
  if (!claudeClient) {
    const apiKey = process.env.ANTHROPIC_API_KEY;

    if (!apiKey) {
      throw new Error(
        'ANTHROPIC_API_KEY is not set. Please add it to your .env.local file.'
      );
    }

    claudeClient = new Anthropic({
      apiKey,
      timeout: AI_CONFIG.timeout,
      maxRetries: AI_CONFIG.retry.maxRetries,
    });
  }

  return claudeClient;
}

// =============================================================================
// COST CALCULATION
// =============================================================================

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface CostCalculation extends TokenUsage {
  costUsd: number;
  inputCostUsd: number;
  outputCostUsd: number;
}

/**
 * Calculate the cost of API usage based on token counts
 */
export function calculateCost(usage: TokenUsage): CostCalculation {
  const inputCostUsd = (usage.inputTokens / 1_000_000) * AI_CONFIG.costs.input;
  const outputCostUsd = (usage.outputTokens / 1_000_000) * AI_CONFIG.costs.output;
  const costUsd = inputCostUsd + outputCostUsd;

  return {
    ...usage,
    inputCostUsd,
    outputCostUsd,
    costUsd,
  };
}

/**
 * Format cost for display (e.g., "$0.0042" or "$0.15")
 */
export function formatCost(costUsd: number): string {
  if (costUsd < 0.01) {
    return `$${costUsd.toFixed(4)}`;
  }
  return `$${costUsd.toFixed(2)}`;
}

/**
 * Format token count for display (e.g., "1.2K" or "15.3K")
 */
export function formatTokens(tokens: number): string {
  if (tokens < 1000) {
    return tokens.toString();
  }
  return `${(tokens / 1000).toFixed(1)}K`;
}

// =============================================================================
// TYPES
// =============================================================================

export interface HeuristicScores {
  visibilityStatus: number;
  matchRealWorld: number;
  userControl: number;
  consistency: number;
  errorPrevention: number;
  recognitionRecall: number;
  flexibilityEfficiency: number;
  aestheticDesign: number;
  errorRecovery: number;
  helpDocumentation: number;
}

export interface StepClassification {
  step: number;
  type: string; // e.g. 'landing-page', 'pricing-page', 'checkout', 'signup-form'
  label: string; // human-readable, e.g. 'Pricing Page'
}

export interface FrictionPoint {
  step: number;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: 'ux' | 'copy' | 'visual' | 'flow' | 'trust' | 'technical' | 'accessibility';
  heuristic: string;
  issue: string;
  impact: string;
  evidence: string;
}

export interface Recommendation {
  priority: 'p0' | 'p1' | 'p2';
  title: string;
  description: string;
  expectedImpact: string;
  effort: 'low' | 'medium' | 'high';
  relatedFrictionPoints: number[]; // step numbers
}

export interface AnalysisResult {
  frictionPoints: FrictionPoint[];
  recommendations: Recommendation[];
  summary: string;
  heuristicScores: HeuristicScores;
}
