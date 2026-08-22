import { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app.js';
import { pool } from '../../src/db/index.js';
import { seedDatabase } from '../../src/db/seeds/seed.js';
import { runMigrations } from '../../src/db/migrate.js';
import { closeRedis } from '../../src/config/redis.js';

describe('Integration Test: Multi-Tenant Boundary & RBAC Isolation', () => {
  let app: FastifyInstance;
  let aliceToken: string; // Org 1 Admin (Acme Corp)
  let bobToken: string; // Org 1 Member (Acme Corp)
  let charlieToken: string; // Org 2 Admin (CyberDyne)

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
    await runMigrations();
    await seedDatabase();

    // 1. Authenticate Alice (Org 1 Admin)
    const aliceLogin = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'admin@acme.com', password: 'Password123!' },
    });
    aliceToken = JSON.parse(aliceLogin.body).tokens.accessToken;

    // 2. Authenticate Bob (Org 1 Member)
    const bobLogin = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'bob@acme.com', password: 'Password123!' },
    });
    bobToken = JSON.parse(bobLogin.body).tokens.accessToken;

    // 3. Authenticate Charlie (Org 2 Admin)
    const charlieLogin = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'admin@cyberdyne.com', password: 'Password123!' },
    });
    charlieToken = JSON.parse(charlieLogin.body).tokens.accessToken;
  });

  afterAll(async () => {
    await app.close();
    await pool.end();
    await closeRedis();
  });

  it('1. Lists only projects belonging to authenticated user organization', async () => {
    const acmeProjectsRes = await app.inject({
      method: 'GET',
      url: '/projects',
      headers: { authorization: `Bearer ${aliceToken}` },
    });

    expect(acmeProjectsRes.statusCode).toBe(200);
    const acmeBody = JSON.parse(acmeProjectsRes.body);
    expect(acmeBody.data.length).toBeGreaterThanOrEqual(2);
    expect(acmeBody.data.some((p: any) => p.name === 'Website Redesign')).toBe(true);
    expect(acmeBody.data.some((p: any) => p.name === 'Autonomous Core Migration')).toBe(false);
  });

  it('2. STRICT 403: Rejects attempts by Org 1 user to access Org 2 project', async () => {
    const charlieProjectsRes = await app.inject({
      method: 'GET',
      url: '/projects',
      headers: { authorization: `Bearer ${charlieToken}` },
    });
    const org2ProjectId = JSON.parse(charlieProjectsRes.body).data[0].id;

    const unauthorizedAccessRes = await app.inject({
      method: 'GET',
      url: `/projects/${org2ProjectId}`,
      headers: { authorization: `Bearer ${aliceToken}` },
    });

    expect(unauthorizedAccessRes.statusCode).toBe(403);
    const body = JSON.parse(unauthorizedAccessRes.body);
    expect(body.code).toBe('CROSS_TENANT_ACCESS_DENIED');
  });

  it('3. Rejects assigning a user from Org 2 to an Org 1 task', async () => {
    const acmeProjectsRes = await app.inject({
      method: 'GET',
      url: '/projects',
      headers: { authorization: `Bearer ${aliceToken}` },
    });
    const org1ProjectId = JSON.parse(acmeProjectsRes.body).data[0].id;

    const taskRes = await app.inject({
      method: 'POST',
      url: `/projects/${org1ProjectId}/tasks`,
      headers: { authorization: `Bearer ${aliceToken}` },
      payload: {
        title: 'Org 1 Sensitive Task',
        status: 'todo',
        priority: 'high',
      },
    });
    expect(taskRes.statusCode).toBe(201);
    const taskId = JSON.parse(taskRes.body).id;

    const charlieMeRes = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: `Bearer ${charlieToken}` },
    });
    const charlieUserId = JSON.parse(charlieMeRes.body).user.userId;

    const assignRes = await app.inject({
      method: 'POST',
      url: `/tasks/${taskId}/assign`,
      headers: { authorization: `Bearer ${aliceToken}` },
      payload: {
        userId: charlieUserId,
      },
    });

    expect(assignRes.statusCode).toBe(400);
    const body = JSON.parse(assignRes.body);
    expect(body.code).toBe('USER_NOT_IN_ORGANIZATION');
  });

  it('4. RBAC: Only org_admin can delete projects', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/projects',
      headers: { authorization: `Bearer ${aliceToken}` },
      payload: { name: 'Temporary Deletable Project' },
    });
    const projectId = JSON.parse(createRes.body).id;

    const bobDeleteRes = await app.inject({
      method: 'DELETE',
      url: `/projects/${projectId}`,
      headers: { authorization: `Bearer ${bobToken}` },
    });
    expect(bobDeleteRes.statusCode).toBe(403);

    const aliceDeleteRes = await app.inject({
      method: 'DELETE',
      url: `/projects/${projectId}`,
      headers: { authorization: `Bearer ${aliceToken}` },
    });
    expect(aliceDeleteRes.statusCode).toBe(200);
  });
});
