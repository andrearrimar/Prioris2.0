import { db } from '@/lib/db';
import { teamMembers } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function hasCompletedOnboarding(userId: string): Promise<boolean> {
  try {
    const membership = await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.userId, userId))
      .limit(1);
    return membership.length > 0;
  } catch (error) {
    console.error('Error checking onboarding status:', error);
    throw error;
  }
}

export async function getOnboardingRedirect(userId: string): Promise<'/journeys' | '/onboarding'> {
  const isOnboarded = await hasCompletedOnboarding(userId);
  return isOnboarded ? '/journeys' : '/onboarding';
}

export async function getDefaultTeamId(userId: string): Promise<string | null> {
  try {
    const membership = await db
      .select({ teamId: teamMembers.teamId })
      .from(teamMembers)
      .where(eq(teamMembers.userId, userId))
      .limit(1);
    return membership.length > 0 ? membership[0].teamId : null;
  } catch {
    return null;
  }
}
