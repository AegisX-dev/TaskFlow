import { eq, and } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { users, organizations, orgMembers } from '../../db/schema.js';
import { AppError, NotFoundError } from '../../middleware/error.middleware.js';
import { ERROR_CODES, UserRole } from '@taskflow/shared';

export class OrgsService {
  /**
   * Get organization details scoped by orgId
   */
  async getOrganization(orgId: string) {
    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, orgId));

    if (!org) {
      throw new NotFoundError('Organization not found', ERROR_CODES.ORG_NOT_FOUND);
    }
    return org;
  }

  /**
   * List all members belonging to an organization
   */
  async listMembers(orgId: string) {
    return db
      .select({
        id: orgMembers.id,
        orgId: orgMembers.orgId,
        userId: users.id,
        email: users.email,
        fullName: users.fullName,
        role: orgMembers.role,
        createdAt: orgMembers.createdAt,
      })
      .from(orgMembers)
      .innerJoin(users, eq(orgMembers.userId, users.id))
      .where(eq(orgMembers.orgId, orgId));
  }

  /**
   * Add a member to organization (org_admin only)
   */
  async addMember(orgId: string, email: string, role: UserRole = 'member') {
    // 1. Find user by email
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()));

    if (!user) {
      throw new NotFoundError('User with this email not found', ERROR_CODES.USER_NOT_FOUND);
    }

    // 2. Check if already member
    const [existingMember] = await db
      .select()
      .from(orgMembers)
      .where(and(eq(orgMembers.orgId, orgId), eq(orgMembers.userId, user.id)));

    if (existingMember) {
      throw new AppError(
        'User is already a member of this organization',
        409,
        ERROR_CODES.BAD_REQUEST
      );
    }

    // 3. Add to organization
    const [membership] = await db
      .insert(orgMembers)
      .values({
        orgId,
        userId: user.id,
        role,
      })
      .returning();

    if (!membership) {
      throw new AppError('Failed to add member', 500, ERROR_CODES.INTERNAL_SERVER_ERROR);
    }

    return {
      membershipId: membership.id,
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: membership.role,
    };
  }
}

export const orgsService = new OrgsService();
