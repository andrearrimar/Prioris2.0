import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { journeys, journeySteps, journeyAnalyses } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { requirePermission } from '@/lib/permissions/require-permission';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const permCtx = await requirePermission(request, 'read_only');
  if (permCtx instanceof NextResponse) return permCtx;

  const { teamId } = permCtx;
  const { id } = await params;

  const [journey] = await db
    .select()
    .from(journeys)
    .where(and(eq(journeys.id, id), eq(journeys.teamId, teamId)))
    .limit(1);

  if (!journey) {
    return NextResponse.json({ error: 'Journey not found' }, { status: 404 });
  }

  const steps = await db
    .select()
    .from(journeySteps)
    .where(eq(journeySteps.journeyId, id))
    .orderBy(journeySteps.stepOrder);

  const [latestAnalysis] = await db
    .select()
    .from(journeyAnalyses)
    .where(eq(journeyAnalyses.journeyId, id))
    .orderBy(desc(journeyAnalyses.analyzedAt))
    .limit(1);

  return NextResponse.json({ data: { ...journey, steps, analysis: latestAnalysis ?? null } });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const permCtx = await requirePermission(request, 'read_write');
  if (permCtx instanceof NextResponse) return permCtx;

  const { teamId } = permCtx;
  const { id } = await params;

  const [journey] = await db
    .select({ id: journeys.id })
    .from(journeys)
    .where(and(eq(journeys.id, id), eq(journeys.teamId, teamId)))
    .limit(1);

  if (!journey) {
    return NextResponse.json({ error: 'Journey not found' }, { status: 404 });
  }

  await db
    .update(journeys)
    .set({ archivedAt: new Date() })
    .where(eq(journeys.id, id));

  return NextResponse.json({ data: { success: true } });
}
