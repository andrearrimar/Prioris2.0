/**
 * Permission Middleware for API Routes
 *
 * Usage in API routes:
 * export const POST = withPermission('read_write', async (req, context) => {
 *   // Your handler code
 *   // User is guaranteed to have read_write role or higher
 * });
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { getUserRole, requireRole, type UserRole } from './check-permission';

// =============================================================================
// MIDDLEWARE TYPES
// =============================================================================

export type RouteHandler = (
  req: NextRequest,
  context?: { params?: Record<string, string> }
) => Promise<NextResponse>;

export interface PermissionContext {
  userId: string;
  teamId: string;
  userRole: UserRole;
}

export type ProtectedRouteHandler = (
  req: NextRequest,
  context: { params?: Record<string, string> },
  permissionContext: PermissionContext
) => Promise<NextResponse>;

// =============================================================================
// MIDDLEWARE FUNCTIONS
// =============================================================================

/**
 * Wraps an API route handler with permission checking
 *
 * @param minRole - Minimum role required (or higher in hierarchy)
 * @param handler - Route handler function
 *
 * @example
 * export const POST = withPermission('read_write', async (req, context, permCtx) => {
 *   // User has read_write role or higher
 *   // permCtx contains: userId, teamId, userRole
 *   const { userId, teamId, userRole } = permCtx;
 *   // ... your code
 * });
 */
export function withPermission(
  minRole: UserRole,
  handler: ProtectedRouteHandler
): RouteHandler {
  return async (req: NextRequest, context?: { params?: Record<string, string> }) => {
    try {
      // 1. Check authentication
      const session = await auth();
      if (!session?.user?.id) {
        return NextResponse.json(
          { error: 'Unauthorized - Please sign in' },
          { status: 401 }
        );
      }

      const userId = session.user.id;

      // 2. Get team ID from request
      // Priority: query param > header > user's primary team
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

      // 3. Get user's role in this team
      const userRole = await getUserRole(userId, teamId);
      if (!userRole) {
        return NextResponse.json(
          { error: 'Forbidden - You are not a member of this team' },
          { status: 403 }
        );
      }

      // 4. Check if user has required role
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

      // 5. Call handler with permission context
      const permissionContext: PermissionContext = {
        userId,
        teamId,
        userRole,
      };

      return await handler(req, context || {}, permissionContext);
    } catch (error) {
      console.error('[Permission Middleware] Error:', error);
      return NextResponse.json(
        { error: 'Internal server error during permission check' },
        { status: 500 }
      );
    }
  };
}

/**
 * Simpler version: just require authentication (no specific role)
 *
 * @example
 * export const GET = withAuth(async (req, context, permCtx) => {
 *   // User is authenticated
 *   const { userId, teamId } = permCtx;
 * });
 */
export function withAuth(handler: ProtectedRouteHandler): RouteHandler {
  return withPermission('read_only', handler);
}

/**
 * Owner-only routes
 */
export function ownerOnly(handler: ProtectedRouteHandler): RouteHandler {
  return withPermission('owner', handler);
}

/**
 * Admin or higher
 */
export function adminOnly(handler: ProtectedRouteHandler): RouteHandler {
  return withPermission('admin', handler);
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Get user's primary team ID
 * TODO: In future, store active team in session or user preferences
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
