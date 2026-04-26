import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { journeys, journeySteps, journeyAnalyses } from '@/lib/db/schema';
import { eq, desc, and, isNull } from 'drizzle-orm';
import { requirePermission } from '@/lib/permissions/require-permission';
import { createJourneySchema } from '@/lib/validations/journey';

export async function GET(request: NextRequest) {
  const permCtx = await requirePermission(request, 'read_only');
  if (permCtx instanceof NextResponse) return permCtx;

  const { teamId } = permCtx;

  const rows = await db
    .select({
      id: journeys.id,
      name: journeys.name,
      description: journeys.description,
      type: journeys.type,
      subtype: journeys.subtype,
      platformType: journeys.platformType,
      status: journeys.status,
      createdAt: journeys.createdAt,
      updatedAt: journeys.updatedAt,
      globalScore: journeyAnalyses.globalScore,
      frictionPoints: journeyAnalyses.frictionPoints,
    })
    .from(journeys)
    .leftJoin(journeyAnalyses, eq(journeyAnalyses.journeyId, journeys.id))
    .where(and(eq(journeys.teamId, teamId), isNull(journeys.archivedAt)))
    .orderBy(desc(journeys.createdAt));

  // Get step counts in parallel
  const journeyIds = [...new Set(rows.map((j) => j.id))];
  const stepCounts = await Promise.all(
    journeyIds.map((id) =>
      db
        .select({ id: journeySteps.id })
        .from(journeySteps)
        .where(eq(journeySteps.journeyId, id))
        .then((r) => ({ id, count: r.length }))
    )
  );
  const countMap = Object.fromEntries(stepCounts.map((s) => [s.id, s.count]));

  const data = rows.map((j) => {
    const fps = Array.isArray(j.frictionPoints) ? j.frictionPoints as Array<{ severity: string }> : [];
    const criticalCount = fps.filter((fp) => fp.severity === 'critical' || fp.severity === 'high').length;
    return {
      id: j.id,
      name: j.name,
      description: j.description,
      type: j.type,
      subtype: j.subtype,
      platformType: j.platformType,
      status: j.status,
      createdAt: j.createdAt,
      updatedAt: j.updatedAt,
      stepCount: countMap[j.id] ?? 0,
      globalScore: j.globalScore ?? null,
      criticalCount,
    };
  });

  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const permCtx = await requirePermission(request, 'read_write');
  if (permCtx instanceof NextResponse) return permCtx;

  const { userId, teamId } = permCtx;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const parsed = createJourneySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const [journey] = await db
    .insert(journeys)
    .values({
      teamId,
      createdBy: userId,
      ...parsed.data,
    })
    .returning();

  return NextResponse.json({ data: journey }, { status: 201 });
}
