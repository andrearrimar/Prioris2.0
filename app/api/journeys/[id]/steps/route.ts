import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { journeys, journeySteps } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { requirePermission } from '@/lib/permissions/require-permission';
import { upsertStepsSchema } from '@/lib/validations/journey';

export async function POST(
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const parsed = upsertStepsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  // Replace all steps for this journey
  await db.delete(journeySteps).where(eq(journeySteps.journeyId, id));

  const inserted = await db
    .insert(journeySteps)
    .values(
      parsed.data.steps.map((step) => ({
        journeyId: id,
        name: step.name,
        stepOrder: step.stepOrder,
        screenshotUrl: step.screenshotUrl ?? null,
        conversionRate: step.conversionRate?.toString() ?? null,
      }))
    )
    .returning();

  return NextResponse.json({ data: inserted }, { status: 201 });
}
