/**
 * Mock Analysis Data
 *
 * Realistic sample data for testing journey analysis without calling the AI API.
 * Enabled via USE_MOCK_AI=true environment variable.
 */

import type { AnalyzeJourneyResult, AnalyzeJourneyParams } from './analyze-journey';
import type { FrictionPoint, Recommendation } from './claude';
import type { StepBenchmarkResult } from '@/lib/benchmarks/benchmark-service';

/**
 * Generate mock friction points based on journey steps
 */
function generateMockFrictionPoints(stepCount: number): FrictionPoint[] {
  const frictionPoints: FrictionPoint[] = [];

  // Always add some friction points for steps 1-3
  if (stepCount >= 1) {
    frictionPoints.push({
      step: 1,
      severity: 'high',
      heuristic: 'H6. Recognition rather than recall',
      category: 'ux',
      issue: 'Form field labels are not clearly visible',
      impact: 'Users may struggle to understand what information is required, leading to form abandonment',
      evidence: 'Input fields have placeholder text only, no persistent labels visible above fields',
    });
  }

  if (stepCount >= 2) {
    frictionPoints.push({
      step: 2,
      severity: 'medium',
      heuristic: 'H4. Consistency and standards',
      category: 'copy',
      issue: 'Call-to-action button text is generic',
      impact: 'Users may not feel compelled to proceed, reducing conversion rates by 10-15%',
      evidence: 'Button says "Submit" instead of describing the value proposition like "Get Started Free"',
    });
  }

  if (stepCount >= 3) {
    frictionPoints.push({
      step: 3,
      severity: 'critical',
      heuristic: 'H5. Error prevention',
      category: 'trust',
      issue: 'Missing security indicators on payment form',
      impact: 'Users may abandon checkout due to security concerns, potentially losing 20-30% of conversions',
      evidence: 'No SSL badge, trust seals, or security messaging visible near credit card input fields',
    });

    frictionPoints.push({
      step: 3,
      severity: 'low',
      heuristic: 'H8. Aesthetic and minimalist design',
      category: 'visual',
      issue: 'Inconsistent spacing between form sections',
      impact: 'Creates visual noise and reduces perceived quality of the interface',
      evidence: 'Gap between billing and shipping sections is 24px while other sections use 16px',
    });
  }

  if (stepCount >= 4) {
    frictionPoints.push({
      step: 4,
      severity: 'medium',
      heuristic: 'H1. Visibility of system status',
      category: 'flow',
      issue: 'No progress indicator visible',
      impact: 'Users cannot estimate time to completion, increasing anxiety and abandonment',
      evidence: 'Multi-step checkout flow without step indicator showing current position',
    });
  }

  if (stepCount >= 5) {
    frictionPoints.push({
      step: 5,
      severity: 'high',
      heuristic: 'H9. Help users recognize, diagnose, and recover from errors',
      category: 'technical',
      issue: 'Error messages are not descriptive',
      impact: 'Users cannot self-correct errors, requiring support intervention',
      evidence: 'Error state shows "Invalid input" without explaining what is wrong or how to fix it',
    });
  }

  return frictionPoints;
}

/**
 * Generate mock recommendations based on friction points
 */
function generateMockRecommendations(frictionPoints: FrictionPoint[]): Recommendation[] {
  const recommendations: Recommendation[] = [];

  // P0 - Critical issues
  const criticalPoints = frictionPoints.filter(fp => fp.severity === 'critical');
  if (criticalPoints.length > 0) {
    recommendations.push({
      priority: 'p0',
      title: 'Add trust signals to payment form',
      description: 'Add SSL badge, trust seals (Norton, McAfee), and "Your data is secure" messaging near sensitive input fields. Consider adding a brief explanation of data handling practices.',
      expectedImpact: 'Reduce payment abandonment by 15-25% based on industry benchmarks',
      effort: 'low',
      relatedFrictionPoints: criticalPoints.map(fp => fp.step),
    });
  }

  // P1 - High priority issues
  const highPoints = frictionPoints.filter(fp => fp.severity === 'high');
  if (highPoints.length > 0) {
    recommendations.push({
      priority: 'p1',
      title: 'Improve form field clarity with persistent labels',
      description: 'Replace placeholder-only inputs with floating labels or persistent labels above fields. Ensure labels remain visible when fields contain content.',
      expectedImpact: 'Reduce form errors by 30-40% and improve completion rate',
      effort: 'low',
      relatedFrictionPoints: highPoints.filter(fp => fp.category === 'ux').map(fp => fp.step),
    });

    recommendations.push({
      priority: 'p1',
      title: 'Implement descriptive error messaging',
      description: 'Replace generic error messages with specific, actionable guidance. Example: "Please enter a valid email address (e.g., name@company.com)"',
      expectedImpact: 'Reduce support tickets related to form errors by 50%',
      effort: 'medium',
      relatedFrictionPoints: highPoints.filter(fp => fp.category === 'technical').map(fp => fp.step),
    });
  }

  // P2 - Medium/Low priority improvements
  const mediumPoints = frictionPoints.filter(fp => fp.severity === 'medium' || fp.severity === 'low');
  if (mediumPoints.length > 0) {
    recommendations.push({
      priority: 'p2',
      title: 'Optimize CTA button copy for conversion',
      description: 'Test value-focused button text like "Start Free Trial" or "Get Access Now" instead of generic "Submit" or "Continue".',
      expectedImpact: 'Potential 10-20% improvement in button click-through rate',
      effort: 'low',
      relatedFrictionPoints: mediumPoints.filter(fp => fp.category === 'copy').map(fp => fp.step),
    });

    recommendations.push({
      priority: 'p2',
      title: 'Add progress indicator for multi-step flows',
      description: 'Implement a step indicator showing current position and total steps. Consider showing estimated time remaining.',
      expectedImpact: 'Reduce mid-flow abandonment by 10-15%',
      effort: 'medium',
      relatedFrictionPoints: mediumPoints.filter(fp => fp.category === 'flow').map(fp => fp.step),
    });
  }

  return recommendations;
}

/**
 * Generate mock summary based on friction points
 */
function generateMockSummary(frictionPoints: FrictionPoint[], journeyName: string): string {
  const criticalCount = frictionPoints.filter(fp => fp.severity === 'critical').length;
  const highCount = frictionPoints.filter(fp => fp.severity === 'high').length;
  const mediumCount = frictionPoints.filter(fp => fp.severity === 'medium').length;

  if (criticalCount > 0) {
    return `The "${journeyName}" journey has ${criticalCount} critical issue${criticalCount > 1 ? 's' : ''} that require immediate attention, particularly around trust signals and security indicators. Addressing these could significantly improve conversion rates. Additionally, ${highCount + mediumCount} lower-priority improvements were identified that could further optimize the user experience.`;
  }

  if (highCount > 0) {
    return `The "${journeyName}" journey is functional but has ${highCount} high-priority issue${highCount > 1 ? 's' : ''} affecting user experience, mainly related to form usability and error handling. ${mediumCount} medium-priority enhancements were also identified for consideration.`;
  }

  return `The "${journeyName}" journey is generally well-designed with ${mediumCount} minor optimization opportunities identified. Focus on the suggested improvements to achieve incremental gains in conversion and user satisfaction.`;
}

// Step type definitions ordered by funnel position
const STEP_TYPE_SEQUENCE = [
  { type: 'landing-page', label: 'Landing Page' },
  { type: 'feature-overview', label: 'Feature Overview' },
  { type: 'pricing-page', label: 'Pricing Page' },
  { type: 'signup-form', label: 'Sign Up Form' },
  { type: 'checkout', label: 'Checkout' },
  { type: 'confirmation', label: 'Confirmation' },
];

// Realistic conversion rate benchmarks per step type
const STEP_BENCHMARKS_BY_TYPE: Record<string, { p25: number; p50: number; p75: number; p90: number; marketContext: string; topPerformers: string }> = {
  'landing-page': {
    p25: 18, p50: 32, p75: 48, p90: 62,
    marketContext: 'B2B SaaS landing pages typically convert 20-45% of visitors to the next step.',
    topPerformers: 'Top performers achieve 60%+ through clear value propositions and strong social proof.',
  },
  'feature-overview': {
    p25: 35, p50: 52, p75: 68, p90: 78,
    marketContext: 'Feature overview pages retain 40-65% of engaged visitors progressing further.',
    topPerformers: 'Leaders achieve 75%+ by using interactive demos and targeted messaging.',
  },
  'pricing-page': {
    p25: 12, p50: 22, p75: 35, p90: 48,
    marketContext: 'Pricing pages convert 15-35% of visitors in B2B SaaS — a key drop-off point.',
    topPerformers: 'Top performers reach 45%+ using transparent pricing, annual discounts, and clear ROI messaging.',
  },
  'signup-form': {
    p25: 40, p50: 58, p75: 72, p90: 83,
    marketContext: 'Sign-up forms complete 45-70% when friction is minimized (SSO, fewer fields).',
    topPerformers: 'Best-in-class forms reach 80%+ by offering social login and progressive disclosure.',
  },
  'checkout': {
    p25: 30, p50: 48, p75: 63, p90: 75,
    marketContext: 'SaaS checkout flows complete at 35-60%, with trust signals being the biggest differentiator.',
    topPerformers: 'Leaders achieve 72%+ through security badges, money-back guarantees, and minimal steps.',
  },
  'confirmation': {
    p25: 85, p50: 92, p75: 96, p90: 99,
    marketContext: 'Confirmation pages complete near-universally once users reach this step.',
    topPerformers: 'Highest-performing confirmations drive 30%+ immediate upsell or referral actions.',
  },
};

/**
 * Generate mock step classifications based on step order
 */
function generateMockStepClassifications(stepCount: number): Array<{ step: number; type: string; label: string }> {
  return Array.from({ length: stepCount }, (_, i) => {
    const entry = STEP_TYPE_SEQUENCE[Math.min(i, STEP_TYPE_SEQUENCE.length - 1)];
    return { step: i + 1, type: entry.type, label: entry.label };
  });
}

/**
 * Generate mock step benchmarks matching StepBenchmarkResult interface
 */
function generateMockStepBenchmarks(
  stepClassifications: Array<{ step: number; type: string; label: string }>,
): StepBenchmarkResult[] {
  return stepClassifications.map(({ step, type, label }) => {
    const benchmarks = STEP_BENCHMARKS_BY_TYPE[type] ?? STEP_BENCHMARKS_BY_TYPE['pricing-page'];
    return {
      step,
      stepType: type,
      stepLabel: label,
      percentiles: {
        p25: benchmarks.p25,
        p50: benchmarks.p50,
        p75: benchmarks.p75,
        p90: benchmarks.p90,
      },
      insights: {
        marketContext: benchmarks.marketContext,
        topPerformers: benchmarks.topPerformers,
        improvementPotential: 'Based on the friction points identified, addressing key issues could improve conversion by 10-20%.',
      },
      confidence: 'medium' as const,
      dataSource: 'ai-generated' as const,
      cached: false,
    };
  });
}

/**
 * Generate complete mock analysis result
 */
export function generateMockAnalysis(params: AnalyzeJourneyParams): AnalyzeJourneyResult {
  const startTime = Date.now();

  // Simulate some processing time (500-1500ms)
  const simulatedDelay = 500 + Math.random() * 1000;

  const frictionPoints = generateMockFrictionPoints(params.steps.length);
  const recommendations = generateMockRecommendations(frictionPoints);
  const summary = generateMockSummary(frictionPoints, params.journeyName);
  const stepClassifications = generateMockStepClassifications(params.steps.length);
  const stepBenchmarks = generateMockStepBenchmarks(stepClassifications);

  const processingTimeMs = Math.round(Date.now() - startTime + simulatedDelay);

  // Mock token usage (realistic values)
  const mockInputTokens = 2500 + params.steps.length * 1200; // ~1200 tokens per image
  const mockOutputTokens = 800 + frictionPoints.length * 150 + recommendations.length * 200;

  console.log(`[Mock AI] Generated mock analysis for journey: ${params.journeyId}`);
  console.log(`[Mock AI] ${frictionPoints.length} friction points, ${recommendations.length} recommendations`);
  console.log(`[Mock AI] ${stepClassifications.length} step classifications, ${stepBenchmarks.length} step benchmarks`);
  console.log(`[Mock AI] Simulated processing time: ${processingTimeMs}ms`);

  // Generate mock benchmark if company context available
  const mockBenchmark = params.companyContext?.industry ? {
    percentiles: {
      p25: 12,
      p50: 22,
      p75: 35,
      p90: 48,
    },
    insights: {
      marketContext: `${params.companyContext.industry} companies typically see conversion rates between 15-35% for similar journeys.`,
      topPerformers: 'Top performers in this segment achieve 45%+ conversion rates through optimized UX.',
      improvementPotential: 'Based on the friction points identified, there is potential to improve by 10-20%.',
    },
    sampleSize: 0,
    dataSource: 'ai-generated' as const,
    confidence: 'medium' as const,
    generatedAt: new Date(),
    cached: false,
  } : null;

  return {
    stepBenchmarks,
    stepClassifications,
    analysis: {
      frictionPoints,
      recommendations,
      summary,
      heuristicScores: {
        visibilityStatus: 7,
        matchRealWorld: 7,
        userControl: 8,
        consistency: 6,
        errorPrevention: 5,
        recognitionRecall: 6,
        flexibilityEfficiency: 7,
        aestheticDesign: 7,
        errorRecovery: 4,
        helpDocumentation: 6,
      },
    },
    benchmark: mockBenchmark,
    metadata: {
      aiModel: 'mock-model',
      aiTokensInput: mockInputTokens,
      aiTokensOutput: mockOutputTokens,
      aiCostUsd: 0, // No cost for mock
      processingTimeMs,
    },
  };
}
