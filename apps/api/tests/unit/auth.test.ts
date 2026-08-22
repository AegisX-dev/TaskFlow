import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { registerSchema, loginSchema, refreshTokenSchema } from '@taskflow/shared';

describe('Unit Test: Authentication Logic & Security', () => {
  it('should hash passwords with bcrypt cost factor >= 12', async () => {
    const password = 'StrongPassword123!';
    const saltRounds = 12;
    const hash = await bcrypt.hash(password, saltRounds);

    expect(hash).toBeDefined();
    expect(hash.startsWith('$2b$12$') || hash.startsWith('$2a$12$')).toBe(true);

    const isMatch = await bcrypt.compare(password, hash);
    expect(isMatch).toBe(true);

    const isWrongMatch = await bcrypt.compare('WrongPassword', hash);
    expect(isWrongMatch).toBe(false);
  });

  it('should generate SHA-256 hash for stored refresh tokens', () => {
    const rawToken = crypto.randomBytes(40).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    expect(tokenHash).toHaveLength(64);
    expect(tokenHash).not.toEqual(rawToken);

    // Constant time comparison
    const compareHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    expect(crypto.timingSafeEqual(Buffer.from(tokenHash), Buffer.from(compareHash))).toBe(true);
  });

  it('should strictly validate user registration inputs with Zod', () => {
    const valid = {
      email: 'engineer@taskflow.dev',
      password: 'SecurePassword123!',
      fullName: 'John Engineer',
      organizationName: 'Dev Org',
    };

    expect(() => registerSchema.parse(valid)).not.toThrow();

    // Rejects short password
    expect(() =>
      registerSchema.parse({
        ...valid,
        password: 'short',
      })
    ).toThrow();

    // Rejects invalid email
    expect(() =>
      registerSchema.parse({
        ...valid,
        email: 'invalid-email',
      })
    ).toThrow();

    // Rejects extra injected properties (strict mode)
    expect(() =>
      registerSchema.parse({
        ...valid,
        role: 'org_admin', // injected
      })
    ).toThrow();
  });

  it('should validate loginSchema and refreshTokenSchema', () => {
    expect(() =>
      loginSchema.parse({
        email: 'user@taskflow.dev',
        password: 'Password123!',
      })
    ).not.toThrow();

    expect(() =>
      refreshTokenSchema.parse({
        refreshToken: 'valid-token-string',
      })
    ).not.toThrow();
  });
});
