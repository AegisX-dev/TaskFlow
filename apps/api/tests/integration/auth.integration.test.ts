import { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app.js';
import { pool } from '../../src/db/index.js';
import { runMigrations } from '../../src/db/migrate.js';
import { closeRedis } from '../../src/config/redis.js';

describe('Integration Test: Authentication Flow & Token Rotation', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
    await runMigrations();
  });

  afterAll(async () => {
    await app.close();
    await pool.end();
    await closeRedis();
  });

  const testUser = {
    email: `integration_test_${Date.now()}@taskflow.dev`,
    password: 'Password123!',
    fullName: 'Integration Test User',
    organizationName: 'Test Organization Inc',
  };

  let refreshToken: string;
  let accessToken: string;

  it('1. POST /auth/register - Successfully registers user and organization', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: testUser,
    });

    expect(response.statusCode).toBe(201);
    const body = JSON.parse(response.body);

    expect(body.user).toBeDefined();
    expect(body.user.email).toBe(testUser.email.toLowerCase());
    expect(body.user.role).toBe('org_admin');
    expect(body.tokens.accessToken).toBeDefined();
    expect(body.tokens.refreshToken).toBeDefined();
  });

  it('2. POST /auth/register - Rejects duplicate email registration with 409', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: testUser,
    });

    expect(response.statusCode).toBe(409);
    const body = JSON.parse(response.body);
    expect(body.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('3. POST /auth/login - Authenticates with valid credentials', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email: testUser.email,
        password: testUser.password,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.tokens.accessToken).toBeDefined();
    expect(body.tokens.refreshToken).toBeDefined();

    accessToken = body.tokens.accessToken;
    refreshToken = body.tokens.refreshToken;
  });

  it('4. POST /auth/login - Rejects invalid password with 401', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email: testUser.email,
        password: 'WrongPassword!',
      },
    });

    expect(response.statusCode).toBe(401);
    const body = JSON.parse(response.body);
    expect(body.code).toBe('INVALID_CREDENTIALS');
  });

  it('5. GET /auth/me - Returns user context with valid Bearer token', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.user.email).toBe(testUser.email.toLowerCase());
  });

  it('6. POST /auth/refresh - Successfully rotates refresh token and invalidates old token', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: {
        refreshToken,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.tokens.accessToken).toBeDefined();
    expect(body.tokens.refreshToken).toBeDefined();
    expect(body.tokens.refreshToken).not.toBe(refreshToken);

    const newRefreshToken = body.tokens.refreshToken;

    const secondRefreshResponse = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: {
        refreshToken,
      },
    });

    expect(secondRefreshResponse.statusCode).toBe(401);
    expect(JSON.parse(secondRefreshResponse.body).code).toBe('TOKEN_INVALID');

    refreshToken = newRefreshToken;
  });

  it('7. POST /auth/logout - Revokes active refresh token', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/logout',
      payload: {
        refreshToken,
      },
    });

    expect(response.statusCode).toBe(200);

    const failedRefresh = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: {
        refreshToken,
      },
    });

    expect(failedRefresh.statusCode).toBe(401);
  });
});
