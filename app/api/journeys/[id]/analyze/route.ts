import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { journeys, journeySteps, journeyAnalyses, companies, teams } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { requirePermission } from '@/lib/permissions/require-permission';
import { checkAnalysisRateLimit } from '@/lib/rate-limit';
import { analyzeJourney } from '@/lib/ai/analyze-journey';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const permCtx = await requirePermission(request, 'read_write');
  if (permCtx instanceof NextResponse) return permCtx;

  const { teamId } = permCtx;
  const { id } = await params;

  // Rate limit
  const rateLimit = checkAnalysisRateLimit(id);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Analysis rate limit reached. Please wait before retrying.' },
      { status: 429 }
    );
  }

  // Load journey
  const [journey] = await db
    .select()
    .from(journeys)
    .where(and(eq(journeys.id, id), eq(journeys.teamId, teamId)))
    .limit(1);

  if (!journey) {
    return NextResponse.json({ error: 'Journey not found' }, { status: 404 });
  }

  if (journey.status === 'analyzing') {
    return NextResponse.json({ error: 'Analysis already in progress' }, { status: 409 });
  }

  // Load steps
  const steps = await db
    .select()
    .from(journeySteps)
    .where(eq(journeySteps.journeyId, id))
    .orderBy(journeySteps.stepOrder);

  if (steps.length === 0) {
    return NextResponse.json({ error: 'Journey has no steps to analyse' }, { status: 400 });
  }

  const stepsWithScreenshots = steps.filter((s) => s.screenshotUrl);
  if (stepsWithScreenshots.length === 0) {
    return NextResponse.json({ error: 'Add at least one screenshot before analysing' }, { status: 400 });
  }

  // Load company context via team
  const [team] = await db
    .select({ companyId: teams.companyId })
    .from(teams)
    .where(eq(teams.id, teamId))
    .limit(1);

  let companyContext: { industry?: string; geography?: string } = {};
  if (team?.companyId) {
    const [company] = await db
      .select({ industry: companies.industry, geography: companies.geography })
      .from(companies)
      .where(eq(companies.id, team.companyId))
      .limit(1);
    if (company) companyContext = { industry: company.industry, geography: company.geography };
  }

  // Set status to analyzing
  await db.update(journeys).set({ status: 'analyzing', updatedAt: new Date() }).where(eq(journeys.id, id));

  try {
    const result = await analyzeJourney({
      journeyId: id,
      journeyName: journey.name,
      journeyType: journey.type,
      journeySubtype: journey.subtype ?? undefined,
      platformType: journey.platformType ?? undefined,
      steps: stepsWithScreenshots.map((s) => ({
        stepOrder: s.stepOrder,
        screenshotUrl: s.screenshotUrl!,
        conversionRate: s.conversionRate ? parseFloat(s.conversionRate) : undefined,
      })),
      companyContext,
    });

    // Save analysis
    const [analysis] = await db
      .insert(journeyAnalyses)
      .values({
        journeyId: id,
        summary: result.analysis.summary,
        frictionPoints: result.analysis.frictionPoints,
        recommendations: result.analysis.recommendations,
        benchmarkData: result.benchmark
          ? { overall: result.benchmark, steps: result.stepBenchmarks }
          : null,
        globalScore: Math.round(
          Object.values(result.analysis.heuristicScores).reduce((a, b) => a + b, 0) /
            Object.values(result.analysis.heuristicScores).length
        ),
        aiModel: result.metadata.aiModel,
        aiTokensInput: result.metadata.aiTokensInput,
        aiTokensOutput: result.metadata.aiTokensOutput,
        aiCostUsd: result.metadata.aiCostUsd.toString(),
        processingTimeMs: result.metadata.processingTimeMs,
      })
      .returning();

    await db.update(journeys).set({ status: 'completed', updatedAt: new Date() }).where(eq(journeys.id, id));

    return NextResponse.json({ data: { analysisId: analysis.id } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Analysis failed';
    await db
      .insert(journeyAnalyses)
      .values({
        journeyId: id,
        frictionPoints: [],
        recommendations: [],
        errorMessage: message,
      });
    await db.update(journeys).set({ status: 'failed', updatedAt: new Date() }).where(eq(journeys.id, id));

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
