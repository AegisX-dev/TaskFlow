import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { eq, and, isNull, gt } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { users, organizations, orgMembers, refreshTokens } from '../../db/schema.js';
import { env } from '../../config/env.js';
import { AppError, UnauthorizedError } from '../../middleware/error.middleware.js';
import {
  ERROR_CODES,
  RegisterInput,
  LoginInput,
  AuthResponse,
  AuthUserContext,
} from '@taskflow/shared';

export class AuthService {
  /**
   * Hash plain token string with SHA-256 for secure DB storage
   */
  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  /**
   * Register a new user and create their primary organization
   */
  async register(
    input: RegisterInput,
    signJwt: (payload: AuthUserContext, options?: { expiresIn?: string }) => string
  ): Promise<AuthResponse> {
    // 1. Check if user already exists
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, input.email.toLowerCase()));

    if (existingUser) {
      throw new AppError(
        'User with this email already exists',
        409,
        ERROR_CODES.EMAIL_ALREADY_EXISTS
      );
    }

    // 2. Hash password with bcrypt cost factor >= 12
    const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);

    // 3. Execute atomic registration transaction
    const result = await db.transaction(async (tx) => {
      const [newUser] = await tx
        .insert(users)
        .values({
          email: input.email.toLowerCase(),
          passwordHash,
          fullName: input.fullName,
        })
        .returning();

      if (!newUser) {
        throw new AppError('Failed to create user', 500, ERROR_CODES.INTERNAL_SERVER_ERROR);
      }

      // Generate organization slug
      const baseSlug = input.organizationName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const uniqueSlug = `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`;

      const [newOrg] = await tx
        .insert(organizations)
        .values({
          name: input.organizationName,
          slug: uniqueSlug,
        })
        .returning();

      if (!newOrg) {
        throw new AppError('Failed to create organization', 500, ERROR_CODES.INTERNAL_SERVER_ERROR);
      }

      // Assign user as org_admin
      const [membership] = await tx
        .insert(orgMembers)
        .values({
          orgId: newOrg.id,
          userId: newUser.id,
          role: 'org_admin',
        })
        .returning();

      if (!membership) {
        throw new AppError('Failed to assign membership', 500, ERROR_CODES.INTERNAL_SERVER_ERROR);
      }

      return { user: newUser, org: newOrg, role: membership.role };
    });

    const userContext: AuthUserContext = {
      userId: result.user.id,
      email: result.user.email,
      fullName: result.user.fullName,
      orgId: result.org.id,
      orgName: result.org.name,
      role: result.role,
    };

    const tokens = await this.generateTokens(userContext, signJwt);

    return {
      user: userContext,
      tokens,
    };
  }

  /**
   * Authenticate user with email and password
   */
  async login(
    input: LoginInput,
    signJwt: (payload: AuthUserContext, options?: { expiresIn?: string }) => string,
    deviceInfo?: string
  ): Promise<AuthResponse> {
    // 1. Fetch user by email
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, input.email.toLowerCase()));

    if (!user) {
      throw new UnauthorizedError('Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
    }

    // 2. Verify password with bcrypt
    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
    }

    // 3. Fetch user's primary organization membership
    const [membership] = await db
      .select({
        role: orgMembers.role,
        orgId: organizations.id,
        orgName: organizations.name,
      })
      .from(orgMembers)
      .innerJoin(organizations, eq(orgMembers.orgId, organizations.id))
      .where(eq(orgMembers.userId, user.id))
      .limit(1);

    if (!membership) {
      throw new AppError(
        'User does not belong to any organization',
        403,
        ERROR_CODES.USER_NOT_IN_ORGANIZATION
      );
    }

    const userContext: AuthUserContext = {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      orgId: membership.orgId,
      orgName: membership.orgName,
      role: membership.role,
    };

    const tokens = await this.generateTokens(userContext, signJwt, deviceInfo);

    return {
      user: userContext,
      tokens,
    };
  }

  /**
   * Refresh Token Rotation
   */
  async refresh(
    rawRefreshToken: string,
    signJwt: (payload: AuthUserContext, options?: { expiresIn?: string }) => string,
    deviceInfo?: string
  ): Promise<AuthResponse> {
    const tokenHash = this.hashToken(rawRefreshToken);
    const now = new Date();

    // 1. Find valid refresh token
    const [storedToken] = await db
      .select()
      .from(refreshTokens)
      .where(
        and(
          eq(refreshTokens.tokenHash, tokenHash),
          isNull(refreshTokens.revokedAt),
          gt(refreshTokens.expiresAt, now)
        )
      );

    if (!storedToken) {
      throw new UnauthorizedError('Refresh token is invalid or expired', ERROR_CODES.TOKEN_INVALID);
    }

    // 2. Fetch user and organization
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, storedToken.userId));

    if (!user) {
      throw new UnauthorizedError('User no longer exists', ERROR_CODES.USER_NOT_FOUND);
    }

    const [membership] = await db
      .select({
        role: orgMembers.role,
        orgId: organizations.id,
        orgName: organizations.name,
      })
      .from(orgMembers)
      .innerJoin(organizations, eq(orgMembers.orgId, organizations.id))
      .where(eq(orgMembers.userId, user.id))
      .limit(1);

    if (!membership) {
      throw new AppError('User has no active organization', 403, ERROR_CODES.USER_NOT_IN_ORGANIZATION);
    }

    // 3. Token Rotation: Revoke old token and issue new token inside transaction
    const newRawRefreshToken = crypto.randomBytes(40).toString('hex');
    const newTokenHash = this.hashToken(newRawRefreshToken);
    const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

    await db.transaction(async (tx) => {
      // Revoke old token
      await tx
        .update(refreshTokens)
        .set({ revokedAt: now })
        .where(eq(refreshTokens.id, storedToken.id));

      // Insert rotated new token
      await tx.insert(refreshTokens).values({
        userId: user.id,
        tokenHash: newTokenHash,
        deviceInfo: deviceInfo || storedToken.deviceInfo,
        expiresAt,
      });
    });

    const userContext: AuthUserContext = {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      orgId: membership.orgId,
      orgName: membership.orgName,
      role: membership.role,
    };

    const accessToken = signJwt(userContext, { expiresIn: env.JWT_ACCESS_TTL });

    return {
      user: userContext,
      tokens: {
        accessToken,
        refreshToken: newRawRefreshToken,
        expiresIn: 15 * 60,
        tokenType: 'Bearer',
      },
    };
  }

  /**
   * Logout
   */
  async logout(rawRefreshToken: string): Promise<void> {
    const tokenHash = this.hashToken(rawRefreshToken);
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, tokenHash));
  }

  /**
   * Logout All Devices
   */
  async logoutAll(userId: string): Promise<void> {
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
  }

  /**
   * Helper: Generate Access Token & Refresh Token pair
   */
  private async generateTokens(
    userContext: AuthUserContext,
    signJwt: (payload: AuthUserContext, options?: { expiresIn?: string }) => string,
    deviceInfo?: string
  ) {
    const accessToken = signJwt(userContext, { expiresIn: env.JWT_ACCESS_TTL });

    const rawRefreshToken = crypto.randomBytes(40).toString('hex');
    const tokenHash = this.hashToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

    await db.insert(refreshTokens).values({
      userId: userContext.userId,
      tokenHash,
      deviceInfo: deviceInfo || 'Unknown Device',
      expiresAt,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: 15 * 60,
      tokenType: 'Bearer' as const,
    };
  }
}

export const authService = new AuthService();
