import { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app.js';
import { pool } from '../../src/db/index.js';
import { seedDatabase } from '../../src/db/seeds/seed.js';
import { runMigrations } from '../../src/db/migrate.js';
import { closeRedis } from '../../src/config/redis.js';

describe('Integration Test: Tasks CRUD, Filtering, Full-Text Search, and Comments', () => {
  let app: FastifyInstance;
  let aliceToken: string;
  let projectId: string;
  let createdTaskId: string;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
    await runMigrations();
    await seedDatabase();

    const loginRes = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'admin@acme.com', password: 'Password123!' },
    });
    aliceToken = JSON.parse(loginRes.body).tokens.accessToken;

    const projectsRes = await app.inject({
      method: 'GET',
      url: '/projects',
      headers: { authorization: `Bearer ${aliceToken}` },
    });
    projectId = JSON.parse(projectsRes.body).data[0].id;
  });

  afterAll(async () => {
    await app.close();
    await pool.end();
    await closeRedis();
  });

  it('1. POST /projects/:projectId/tasks - Creates a new task', async () => {
    const res = await app.inject({
      method: 'POST',
      url: `/projects/${projectId}/tasks`,
      headers: { authorization: `Bearer ${aliceToken}` },
      payload: {
        title: 'High Priority Integration Architecture Task',
        description: 'Design zero-trust authentication boundary and service meshes.',
        status: 'todo',
        priority: 'urgent',
        dueDate: new Date(Date.now() + 86400000).toISOString(),
      },
    });

    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body);
    expect(body.id).toBeDefined();
    expect(body.title).toBe('High Priority Integration Architecture Task');
    expect(body.priority).toBe('urgent');
    createdTaskId = body.id;
  });

  it('2. GET /projects/:projectId/tasks - Supports filtering by status & priority', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/projects/${projectId}/tasks?status=todo&priority=urgent`,
      headers: { authorization: `Bearer ${aliceToken}` },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data).toBeDefined();
    expect(body.total).toBeGreaterThanOrEqual(1);
    expect(body.page).toBe(1);
  });

  it('3. GET /projects/:projectId/tasks - Supports cursor-based pagination', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/projects/${projectId}/tasks?cursor=${Buffer.from(new Date().toISOString()).toString('base64')}&limit=2`,
      headers: { authorization: `Bearer ${aliceToken}` },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data).toBeDefined();
    expect(body.data.length).toBeLessThanOrEqual(2);
  });

  it('4. PATCH /tasks/:id - Updates task details', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: `/tasks/${createdTaskId}`,
      headers: { authorization: `Bearer ${aliceToken}` },
      payload: {
        status: 'in_progress',
        priority: 'high',
      },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.status).toBe('in_progress');
    expect(body.priority).toBe('high');
  });

  it('5. PATCH /tasks/bulk-status - Bulk updates status of multiple tasks (Bonus)', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/tasks/bulk-status',
      headers: { authorization: `Bearer ${aliceToken}` },
      payload: {
        taskIds: [createdTaskId],
        status: 'done',
      },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.updatedCount).toBe(1);
    expect(body.taskIds).toContain(createdTaskId);
  });

  it('6. GET /tasks/search - Full-text search with PostgreSQL tsvector (Bonus)', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/tasks/search?q=Landing',
      headers: { authorization: `Bearer ${aliceToken}` },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data).toBeDefined();
    expect(body.data.length).toBeGreaterThanOrEqual(1);
    expect(body.data[0].title).toContain('Landing');
  });

  it('7. POST /tasks/:id/comments & GET /tasks/:id/comments - Adds and retrieves sanitized comments', async () => {
    const addCommentRes = await app.inject({
      method: 'POST',
      url: `/tasks/${createdTaskId}/comments`,
      headers: { authorization: `Bearer ${aliceToken}` },
      payload: {
        content: 'Clean comment with <strong>bold</strong> text and sanitized payload.',
      },
    });

    expect(addCommentRes.statusCode).toBe(201);
    const commentBody = JSON.parse(addCommentRes.body);
    expect(commentBody.content).toContain('<strong>bold</strong>');

    const listCommentRes = await app.inject({
      method: 'GET',
      url: `/tasks/${createdTaskId}/comments`,
      headers: { authorization: `Bearer ${aliceToken}` },
    });

    expect(listCommentRes.statusCode).toBe(200);
    const listBody = JSON.parse(listCommentRes.body);
    expect(listBody.data.length).toBeGreaterThanOrEqual(1);
  });

  it('8. DELETE /tasks/:id - Soft deletes task', async () => {
    const deleteRes = await app.inject({
      method: 'DELETE',
      url: `/tasks/${createdTaskId}`,
      headers: { authorization: `Bearer ${aliceToken}` },
    });

    expect(deleteRes.statusCode).toBe(200);

    // Verify task is soft deleted (not returned in normal GET)
    const getRes = await app.inject({
      method: 'GET',
      url: `/tasks/${createdTaskId}`,
      headers: { authorization: `Bearer ${aliceToken}` },
    });

    expect(getRes.statusCode).toBe(404);
  });
});
