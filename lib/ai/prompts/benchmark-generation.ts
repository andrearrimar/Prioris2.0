/**
 * Benchmark Generation Prompt
 *
 * Generates industry benchmarks based on AI knowledge of market data,
 * research reports, and conversion rate studies.
 */

export interface BenchmarkContext {
  journeyType: 'prototype' | 'live';
  journeyCategory: string; // e.g., 'checkout', 'onboarding', 'signup', 'pricing'
  industry: string;
  companySize: string;
  geography: string;
  userConversionRate?: number; // If available, for context
  // Step-level context (when generating per-step benchmark)
  stepType?: string; // e.g., 'pricing-page', 'checkout', 'signup-form'
  stepLabel?: string; // e.g., 'Pricing Page'
}

export interface GeneratedBenchmark {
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
  dataBasedOn: string; // Description of data sources
}

export function buildBenchmarkGenerationPrompt(context: BenchmarkContext): string {
  const { journeyType, journeyCategory, industry, companySize, geography, userConversionRate, stepType, stepLabel } = context;

  const isStepLevel = !!stepType;
  const subject = isStepLevel
    ? `a "${stepLabel || stepType}" step`
    : `a ${journeyCategory} funnel`;

  const taskDescription = isStepLevel
    ? `What percentage of users typically continue past ${subject} (i.e., the step-level conversion/continuation rate) for ${industry} companies?`
    : `What is the overall end-to-end conversion rate for ${subject} for ${industry} companies?`;

  return `Generate realistic conversion rate benchmarks for ${subject} based on your knowledge of industry research, case studies, and market data.

**Segment Profile:**
- Step/Journey: ${isStepLevel ? stepLabel || stepType : journeyCategory}
- Metric: Step continuation rate (% of users who proceed past this step)
- Industry: ${industry}
- Company Size: ${companySize} employees
- Geography: ${geography}
- Journey Type: ${journeyType}
${userConversionRate !== undefined ? `- This company's current rate: ${userConversionRate.toFixed(1)}%` : ''}

**Task:** ${taskDescription}

Consider: industry-specific patterns, company maturity for ${companySize}-employee companies, ${geography} market behaviour.
Base estimates on known research (Baymard Institute, Nielsen Norman Group, SaaS benchmarking reports).
Be realistic. Values must be internally consistent: p25 < p50 < p75 < p90.

Return JSON:
{
  "percentiles": { "p25": <0-100>, "p50": <0-100>, "p75": <0-100>, "p90": <0-100> },
  "insights": {
    "marketContext": "<1-2 sentences on typical performance for this step type and segment>",
    "topPerformers": "<1 sentence on what top performers achieve>",
    "improvementPotential": "<1 sentence on realistic improvement potential>"
  },
  "confidence": "<high|medium|low>",
  "dataBasedOn": "<brief description of data sources>"
}`;
}

/**
 * Parse benchmark response from Claude
 */
export function parseBenchmarkResponse(text: string): GeneratedBenchmark | null {
  try {
    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) ||
                      text.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      console.error('[Benchmark] No JSON found in response');
      return null;
    }

    const jsonText = jsonMatch[1] || jsonMatch[0];
    const data = JSON.parse(jsonText);

    // Validate structure
    if (!data.percentiles || !data.insights || !data.confidence) {
      console.error('[Benchmark] Invalid benchmark structure');
      return null;
    }

    // Validate percentile consistency
    const { p25, p50, p75, p90 } = data.percentiles;
    if (!(p25 < p50 && p50 < p75 && p75 < p90)) {
      console.error('[Benchmark] Percentiles not in ascending order');
      return null;
    }

    return data as GeneratedBenchmark;
  } catch (error) {
    console.error('[Benchmark] Failed to parse response:', error);
    return null;
  }
}
