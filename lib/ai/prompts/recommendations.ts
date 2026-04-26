import type { FrictionPoint, Recommendation } from '../claude';

/**
 * Build the recommendations prompt based on identified friction points
 */
export function buildRecommendationsPrompt(params: {
  journeyName: string;
  journeyType: 'prototype' | 'live';
  frictionPoints: FrictionPoint[];
  companyContext?: {
    industry?: string;
    outcomes?: string[];
    keyResults?: string[];
  };
}): string {
  const { journeyName, journeyType, frictionPoints, companyContext } = params;

  const frictionSummary = frictionPoints
    .map((fp) => `- Step ${fp.step} [${fp.severity}/${fp.category}]: ${fp.issue}`)
    .join('\n');

  const contextSection = companyContext ? `
**Business Context:**
${companyContext.industry ? `Industry: ${companyContext.industry}` : ''}
${companyContext.outcomes && companyContext.outcomes.length > 0 ? `Company Outcomes:\n${companyContext.outcomes.map(o => `  - ${o}`).join('\n')}` : ''}
${companyContext.keyResults && companyContext.keyResults.length > 0 ? `Team Key Results:\n${companyContext.keyResults.map(kr => `  - ${kr}`).join('\n')}` : ''}
Recommendations MUST align with these business goals.
` : '';

  return `Generate actionable recommendations for "${journeyName}" (${journeyType}) based on these friction points:

${frictionSummary}
${contextSection}
Create 3-8 prioritized recommendations. For each:
- **priority**: p0 (critical blockers) / p1 (significant improvements) / p2 (incremental)
- **title**: Action-oriented (e.g. "Reduce form from 8 to 5 fields")
- **description**: What to change and why
- **expectedImpact**: Quantified or qualified conversion improvement
- **effort**: low (<1 day) / medium (1-3 days) / high (>3 days)
- **relatedFrictionPoints**: Array of step numbers addressed

Group related friction points, balance effort vs. impact.${journeyType === 'prototype' ? ' Focus on fixes before launch.' : ' Consider A/B testing high-impact changes.'}

Return JSON:
{
  "recommendations": [
    {
      "priority": "p0", "title": "...", "description": "...",
      "expectedImpact": "...", "effort": "medium", "relatedFrictionPoints": [1, 2]
    }
  ],
  "summary": "2-3 sentence executive summary of key findings and most critical actions"
}`;
}

/**
 * JSON schema for recommendations validation
 */
export const RECOMMENDATIONS_SCHEMA = {
  type: 'object',
  properties: {
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          priority: { type: 'string', enum: ['p0', 'p1', 'p2'] },
          title: { type: 'string', minLength: 10, maxLength: 100 },
          description: { type: 'string', minLength: 50, maxLength: 500 },
          expectedImpact: { type: 'string', minLength: 20, maxLength: 300 },
          effort: { type: 'string', enum: ['low', 'medium', 'high'] },
          relatedFrictionPoints: {
            type: 'array',
            items: { type: 'number' },
            minItems: 1,
          },
        },
        required: ['priority', 'title', 'description', 'expectedImpact', 'effort', 'relatedFrictionPoints'],
      },
    },
    summary: { type: 'string', minLength: 100, maxLength: 500 },
  },
  required: ['recommendations', 'summary'],
};
