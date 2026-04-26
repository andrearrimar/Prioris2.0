/**
 * Simpler Permission Helpers (Next.js 15+ compatible)
 *
 * Use these helpers inside your route handlers instead of wrapping them
 */

import { auth } from '@/auth';
import { NextResponse } from 'next/server';
import { getUserRole, requireRole, type UserRole } from './check-permission';

export interface PermissionContext {
  userId: string;
  teamId: string;
  userRole: UserRole;
}

/**
 * Require authentication and return permission context
 *
 * Usage:
 * export async function GET(req: Request) {
 *   const permCtx = await requireAuth(req);
 *   if (!permCtx) return permCtx; // Returns 401 response
 *   const { userId, teamId } = permCtx;
 *   // ... your code
 * }
 */
export async function requireAuth(
  req: Request
): Promise<PermissionContext | NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: 'Unauthorized - Please sign in' },
      { status: 401 }
    );
  }

  const userId = session.user.id;

  // Get team ID from request
  const url = new URL(req.url);
  const teamId =
    url.searchParams.get('teamId') ||
    req.headers.get('x-team-id') ||
    await getUserPrimaryTeamId(userId);

  if (!teamId) {
    return NextResponse.json(
      { error: 'No team context found - Please select a team' },
      { status: 400 }
    );
  }

  // Get user's role
  const userRole = await getUserRole(userId, teamId);
  if (!userRole) {
    return NextResponse.json(
      { error: 'Forbidden - You are not a member of this team' },
      { status: 403 }
    );
  }

  return {
    userId,
    teamId,
    userRole,
  };
}

/**
 * Require specific role or higher
 *
 * Usage:
 * export async function POST(req: Request) {
 *   const permCtx = await requirePermission(req, 'read_write');
 *   if (permCtx instanceof NextResponse) return permCtx; // Returns error
 *   const { userId, teamId, userRole } = permCtx;
 *   // ... your code
 * }
 */
export async function requirePermission(
  req: Request,
  minRole: UserRole
): Promise<PermissionContext | NextResponse> {
  const authResult = await requireAuth(req);

  if (authResult instanceof NextResponse) {
    return authResult; // Auth failed
  }

  const { userRole } = authResult;

  // Check role
  if (!requireRole(userRole, minRole)) {
    return NextResponse.json(
      {
        error: `Forbidden - Requires ${minRole} role or higher`,
        userRole,
        requiredRole: minRole,
      },
      { status: 403 }
    );
  }

  return authResult;
}

/**
 * Get user's primary team ID
 */
async function getUserPrimaryTeamId(userId: string): Promise<string | null> {
  const { db } = await import('@/lib/db');
  const { teamMembers } = await import('@/lib/db/schema');
  const { eq } = await import('drizzle-orm');

  const [membership] = await db
    .select({ teamId: teamMembers.teamId })
    .from(teamMembers)
    .where(eq(teamMembers.userId, userId))
    .limit(1);

  return membership?.teamId || null;
}
