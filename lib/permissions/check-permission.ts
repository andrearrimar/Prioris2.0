/**
 * Permission System for Prioris
 *
 * Role hierarchy: Owner > Admin > Read Write > Read Only
 *
 * Permissions by role:
 * - Owner: Full access (create, read, update, delete all resources)
 * - Admin: Manage team, create/edit journeys, invite members
 * - Read Write: Create/edit own journeys, view all
 * - Read Only: View only
 */

import { db } from '@/lib/db';
import { teamMembers, journeys, outcomes, keyResults, companies } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

// =============================================================================
// TYPES
// =============================================================================

export type UserRole = 'owner' | 'admin' | 'read_write' | 'read_only';
export type Resource = 'journey' | 'outcome' | 'key_result' | 'team' | 'company' | 'invitation' | 'brief';
export type Action = 'create' | 'read' | 'update' | 'delete' | 'invite';

interface PermissionCheck {
  userId: string;
  teamId: string;
  resource: Resource;
  action: Action;
  resourceOwnerId?: string; // For checking if user owns the resource
}

// =============================================================================
// ROLE HIERARCHY & PERMISSIONS
// =============================================================================

const ROLE_HIERARCHY: Record<UserRole, number> = {
  owner: 4,
  admin: 3,
  read_write: 2,
  read_only: 1,
};

const PERMISSIONS: Record<Resource, Record<Action, UserRole[]>> = {
  journey: {
    create: ['owner', 'admin', 'read_write'],
    read: ['owner', 'admin', 'read_write', 'read_only'],
    update: ['owner', 'admin', 'read_write'], // read_write can only update own
    delete: ['owner', 'admin'],
    invite: [], // Not applicable
  },
  outcome: {
    create: ['owner', 'admin'],
    read: ['owner', 'admin', 'read_write', 'read_only'],
    update: ['owner', 'admin'],
    delete: ['owner', 'admin'],
    invite: [],
  },
  key_result: {
    create: ['owner', 'admin'],
    read: ['owner', 'admin', 'read_write', 'read_only'],
    update: ['owner', 'admin'],
    delete: ['owner', 'admin'],
    invite: [],
  },
  team: {
    create: ['owner'], // Only owner can create teams
    read: ['owner', 'admin', 'read_write', 'read_only'],
    update: ['owner', 'admin'],
    delete: ['owner'],
    invite: ['owner', 'admin'], // Can invite members
  },
  company: {
    create: ['owner'], // Only owner can create companies
    read: ['owner', 'admin', 'read_write', 'read_only'],
    update: ['owner'],
    delete: ['owner'],
    invite: [],
  },
  invitation: {
    create: ['owner', 'admin'], // Can send invitations
    read: ['owner', 'admin'], // Can view pending invitations
    update: [], // Not applicable (invitations are accepted/revoked, not updated)
    delete: ['owner', 'admin'], // Can revoke invitations
    invite: [],
  },
  brief: {
    create: ['owner', 'admin', 'read_write'],
    read: ['owner', 'admin', 'read_write', 'read_only'],
    update: ['owner', 'admin', 'read_write'],
    delete: ['owner', 'admin'],
    invite: [],
  },
};

// =============================================================================
// PERMISSION CHECKING FUNCTIONS
// =============================================================================

/**
 * Get user's role in a team
 */
export async function getUserRole(userId: string, teamId: string): Promise<UserRole | null> {
  const [member] = await db
    .select({ role: teamMembers.role })
    .from(teamMembers)
    .where(and(
      eq(teamMembers.userId, userId),
      eq(teamMembers.teamId, teamId)
    ))
    .limit(1);

  return member?.role as UserRole || null;
}

/**
 * Check if user has permission to perform action on resource
 *
 * @example
 * // Check if user can create journeys
 * const canCreate = await hasPermission({
 *   userId: 'user-123',
 *   teamId: 'team-456',
 *   resource: 'journey',
 *   action: 'create'
 * });
 *
 * @example
 * // Check if user can update their own journey
 * const canUpdate = await hasPermission({
 *   userId: 'user-123',
 *   teamId: 'team-456',
 *   resource: 'journey',
 *   action: 'update',
 *   resourceOwnerId: 'user-123' // User owns this journey
 * });
 */
export async function hasPermission(check: PermissionCheck): Promise<boolean> {
  const { userId, teamId, resource, action, resourceOwnerId } = check;

  // Get user's role in the team
  const userRole = await getUserRole(userId, teamId);
  if (!userRole) return false; // User not in team

  // Check if role has permission for this action
  const allowedRoles = PERMISSIONS[resource]?.[action] || [];
  if (!allowedRoles.includes(userRole)) {
    // Special case: read_write can update/delete own resources
    if (action === 'update' || action === 'delete') {
      if (userRole === 'read_write' && resourceOwnerId === userId) {
        return true; // User owns the resource
      }
    }
    return false;
  }

  return true;
}

/**
 * Check if user can access a specific resource by ID
 *
 * @example
 * const canAccess = await canAccessResource(userId, 'journey', journeyId);
 */
export async function canAccessResource(
  userId: string,
  resourceType: Resource,
  resourceId: string
): Promise<boolean> {
  try {
    switch (resourceType) {
      case 'journey': {
        const [journey] = await db
          .select({ teamId: journeys.teamId, createdBy: journeys.createdBy })
          .from(journeys)
          .where(eq(journeys.id, resourceId))
          .limit(1);

        if (!journey) return false;

        // Check if user has permission in this team
        return await hasPermission({
          userId,
          teamId: journey.teamId,
          resource: 'journey',
          action: 'read',
          resourceOwnerId: journey.createdBy,
        });
      }

      case 'outcome': {
        const [outcome] = await db
          .select({ companyId: outcomes.companyId })
          .from(outcomes)
          .where(eq(outcomes.id, resourceId))
          .limit(1);

        if (!outcome) return false;

        // Get user's team in this company (simplified - assumes user has one team per company)
        const [membership] = await db
          .select({ teamId: teamMembers.teamId })
          .from(teamMembers)
          .where(eq(teamMembers.userId, userId))
          .limit(1);

        if (!membership) return false;

        return await hasPermission({
          userId,
          teamId: membership.teamId,
          resource: 'outcome',
          action: 'read',
        });
      }

      case 'key_result': {
        const [kr] = await db
          .select({ teamId: keyResults.teamId })
          .from(keyResults)
          .where(eq(keyResults.id, resourceId))
          .limit(1);

        if (!kr) return false;

        return await hasPermission({
          userId,
          teamId: kr.teamId,
          resource: 'key_result',
          action: 'read',
        });
      }

      default:
        return false;
    }
  } catch (error) {
    console.error('[Permissions] Error checking resource access:', error);
    return false;
  }
}

/**
 * Require specific role or higher
 *
 * @example
 * const isAdmin = requireRole(userRole, 'admin'); // true for admin or owner
 */
export function requireRole(userRole: UserRole, minRole: UserRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[minRole];
}

/**
 * Get user's active team ID (for current context)
 * This should typically come from session/context, but can be fetched if needed
 */
export async function getUserActiveTeamId(userId: string): Promise<string | null> {
  const [membership] = await db
    .select({ teamId: teamMembers.teamId })
    .from(teamMembers)
    .where(eq(teamMembers.userId, userId))
    .limit(1);

  return membership?.teamId || null;
}
