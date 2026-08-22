import { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app.js';
import { pool } from '../../src/db/index.js';
import { seedDatabase } from '../../src/db/seeds/seed.js';
import { runMigrations } from '../../src/db/migrate.js';
import { closeRedis } from '../../src/config/redis.js';

describe('Integration Test: Background Job Queue & Task Assignment Flow', () => {
  let app: FastifyInstance;
  let aliceToken: string;
  let bobUserId: string;
  let testTaskId: string;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
    await runMigrations();
    await seedDatabase();

    // Authenticate Alice
    const loginRes = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'admin@acme.com', password: 'Password123!' },
    });
    aliceToken = JSON.parse(loginRes.body).tokens.accessToken;

    // Get Bob's user ID
    const membersRes = await app.inject({
      method: 'GET',
      url: '/orgs/members',
      headers: { authorization: `Bearer ${aliceToken}` },
    });
    const members = JSON.parse(membersRes.body).data;
    const bob = members.find((m: any) => m.email === 'bob@acme.com');
    bobUserId = bob.userId;

    // Get a project task
    const projectsRes = await app.inject({
      method: 'GET',
      url: '/projects',
      headers: { authorization: `Bearer ${aliceToken}` },
    });
    const projectId = JSON.parse(projectsRes.body).data[0].id;

    const taskRes = await app.inject({
      method: 'POST',
      url: `/projects/${projectId}/tasks`,
      headers: { authorization: `Bearer ${aliceToken}` },
      payload: {
        title: 'Queue Notification Test Task',
        status: 'todo',
        priority: 'urgent',
      },
    });
    testTaskId = JSON.parse(taskRes.body).id;
  });

  afterAll(async () => {
    await app.close();
    await pool.end();
    await closeRedis();
  });

  it('1. POST /tasks/:id/assign - Persists assignment and enqueues BullMQ job', async () => {
    const assignRes = await app.inject({
      method: 'POST',
      url: `/tasks/${testTaskId}/assign`,
      headers: { authorization: `Bearer ${aliceToken}` },
      payload: {
        userId: bobUserId,
      },
    });

    expect(assignRes.statusCode).toBe(200);
    const body = JSON.parse(assignRes.body);

    expect(body.assignmentId).toBeDefined();
    expect(body.jobId).toBeDefined();
    expect(body.deduplicated).toBe(false);

    // Verify GET /jobs/:id endpoint returns valid state
    const jobRes = await app.inject({
      method: 'GET',
      url: `/jobs/${body.jobId}`,
      headers: { authorization: `Bearer ${aliceToken}` },
    });

    expect(jobRes.statusCode).toBe(200);
    const jobData = JSON.parse(jobRes.body);
    expect(jobData.id).toBe(body.jobId);
    expect(['pending', 'active', 'completed', 'failed']).toContain(jobData.status);
    expect(jobData.data.taskId).toBe(testTaskId);
    expect(jobData.data.userId).toBe(bobUserId);
  });

  it('2. Enforces 5-second deduplication on rapid duplicate assignments', async () => {
    // Attempt assigning the same user to the same task immediately
    const duplicateAssignRes = await app.inject({
      method: 'POST',
      url: `/tasks/${testTaskId}/assign`,
      headers: { authorization: `Bearer ${aliceToken}` },
      payload: {
        userId: bobUserId,
      },
    });

    expect(duplicateAssignRes.statusCode).toBe(200);
    const body = JSON.parse(duplicateAssignRes.body);
    expect(body.deduplicated).toBe(true);
  });
});
