import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/lib/db';
import { companies, teams, teamMembers } from '@/lib/db/schema';
import { companySchema } from '@/lib/validations/auth';

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const parsed = companySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    );
  }

  const { name, industry, companySize, geography } = parsed.data;

  // neon-http driver doesn't support transactions — sequential inserts
  const [company] = await db
    .insert(companies)
    .values({ name, industry, companySize, geography })
    .returning();

  const [team] = await db
    .insert(teams)
    .values({ companyId: company.id, name: `${name}'s Team` })
    .returning();

  await db.insert(teamMembers).values({
    teamId: team.id,
    userId: session.user.id,
    role: 'owner',
  });

  return NextResponse.json({ data: { company, team } }, { status: 201 });
}
