import type { FrictionPoint } from '../claude';

/**
 * Build the friction analysis prompt for a journey
 */
export function buildFrictionAnalysisPrompt(params: {
  journeyName: string;
  journeyType: 'prototype' | 'live';
  stepCount: number;
  hasConversionRates: boolean;
  companyContext?: {
    industry?: string;
    outcomes?: string[];
    keyResults?: string[];
  };
}): string {
  const { journeyName, journeyType, stepCount, hasConversionRates, companyContext } = params;

  const contextSection = companyContext ? `
**Business Context:**
${companyContext.industry ? `Industry: ${companyContext.industry}` : ''}
${companyContext.outcomes && companyContext.outcomes.length > 0 ? `Company Outcomes:\n${companyContext.outcomes.map(o => `  - ${o}`).join('\n')}` : ''}
${companyContext.keyResults && companyContext.keyResults.length > 0 ? `Team Key Results:\n${companyContext.keyResults.map(kr => `  - ${kr}`).join('\n')}` : ''}
Prioritize friction points that impact these business goals.
` : '';

  return `Analyze this ${journeyType} user journey: "${journeyName}" (${stepCount} steps).${hasConversionRates ? ' Conversion rate data is available per step.' : ' No conversion data (prototype).'}
${contextSection}
Identify all friction points using Nielsen's 10 Usability Heuristics (H1–H10).

For each friction point:
1. **step** (1-${stepCount})
2. **severity**: critical (blocks progress) / high (major frustration) / medium (noticeable friction) / low (minor)
3. **heuristic**: Most relevant Nielsen heuristic (e.g. "H4. Consistency and standards")
4. **category**: ux / copy / visual / flow / trust / technical / accessibility
5. **issue**: One-sentence problem description
6. **impact**: How it affects user behavior and conversion
7. **evidence**: Specific UI element, copy, or pattern observed

**Heuristic Scores:** Score each of the 10 heuristics (0–10) for the ENTIRE journey (10 = perfect, 0 = unusable).

${hasConversionRates ? 'Use conversion data to identify where users drop off most.\n' : ''}Evaluate the full journey flow, not just individual screens. Aim for 5-15 friction points.

**Step Classification:**
For each step, identify its type from this list:
landing-page | hero-section | feature-overview | pricing-page | signup-form | login | checkout | payment-form | confirmation | onboarding-step | dashboard-empty-state | settings | other

Return JSON:
{
  "stepClassifications": [
    { "step": 1, "type": "landing-page", "label": "Landing Page" },
    { "step": 2, "type": "pricing-page", "label": "Pricing Page" }
  ],
  "heuristicScores": {
    "visibilityStatus": 8, "matchRealWorld": 7, "userControl": 9, "consistency": 6,
    "errorPrevention": 5, "recognitionRecall": 8, "flexibilityEfficiency": 7,
    "aestheticDesign": 9, "errorRecovery": 4, "helpDocumentation": 6
  },
  "frictionPoints": [
    {
      "step": 1, "severity": "high", "heuristic": "H4. Consistency and standards",
      "category": "ux", "issue": "...", "impact": "...", "evidence": "..."
    }
  ]
}`;
}

/**
 * JSON schema for friction point validation
 */
export const FRICTION_POINT_SCHEMA = {
  type: 'object',
  properties: {
    heuristicScores: {
      type: 'object',
      properties: {
        visibilityStatus: { type: 'number', minimum: 0, maximum: 10 },
        matchRealWorld: { type: 'number', minimum: 0, maximum: 10 },
        userControl: { type: 'number', minimum: 0, maximum: 10 },
        consistency: { type: 'number', minimum: 0, maximum: 10 },
        errorPrevention: { type: 'number', minimum: 0, maximum: 10 },
        recognitionRecall: { type: 'number', minimum: 0, maximum: 10 },
        flexibilityEfficiency: { type: 'number', minimum: 0, maximum: 10 },
        aestheticDesign: { type: 'number', minimum: 0, maximum: 10 },
        errorRecovery: { type: 'number', minimum: 0, maximum: 10 },
        helpDocumentation: { type: 'number', minimum: 0, maximum: 10 }
      },
      required: [
        'visibilityStatus', 'matchRealWorld', 'userControl', 'consistency',
        'errorPrevention', 'recognitionRecall', 'flexibilityEfficiency',
        'aestheticDesign', 'errorRecovery', 'helpDocumentation'
      ]
    },
    frictionPoints: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          step: { type: 'number', minimum: 1 },
          severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low'] },
          heuristic: { type: 'string' },
          category: { type: 'string', enum: ['ux', 'copy', 'visual', 'flow', 'trust', 'technical', 'accessibility'] },
          issue: { type: 'string', minLength: 10, maxLength: 200 },
          impact: { type: 'string', minLength: 20, maxLength: 300 },
          evidence: { type: 'string', minLength: 10, maxLength: 300 },
        },
        required: ['step', 'severity', 'heuristic', 'category', 'issue', 'impact', 'evidence'],
      },
    },
  },
  required: ['frictionPoints', 'heuristicScores'],
};
