# TaskFlow System Architecture & Technical Design Document

## 1. Executive Summary

TaskFlow is a production-grade, multi-tenant project management platform engineered to demonstrate high-throughput REST API performance, cryptographic security standards, resilient asynchronous job processing, and strict multi-tenant isolation.

---

## 2. Component Architecture Diagram

```
+-------------------------------------------------------------------------+
|                              CLIENT LAYER                               |
|   Next.js 15 Showcase App  |  OpenAPI / Swagger UI  |  Bruno / Postman   |
+------------------------------------+------------------------------------+
                                     |
                                HTTP / JSON
                                     v
+-------------------------------------------------------------------------+
|                           API GATEWAY & SERVICE                         |
|   Fastify 5 (Node.js 22 + TypeScript)                                   |
|   +-----------------------------------------------------------------+   |
|   | Middleware Pipeline:                                            |   |
|   |   - Helmet Security Headers                                     |   |
|   |   - Brotli / Gzip Compression (>1KB threshold)                  |   |
|   |   - Redis Rate Limiter (10 req/min auth, 100 req/min REST)      |   |
|   |   - Fastify JWT Authenticator (15-minute access token TTL)      |   |
|   |   - Tenant Context Guard (Injects & enforces org_id)            |   |
|   |   - Zod Strict Input Validator & HTML Sanitizer                 |   |
|   +-----------------------------------------------------------------+   |
+-------------------+-----------------------------+-----------------------+
                    |                             |
             Scoped SQL Queries            Enqueue Notification
                    |                             |
                    v                             v
+-----------------------------------+     +-------------------------------+
|         DATA PERSISTENCE          |     |      ASYNC QUEUE & CACHE      |
|   PostgreSQL 16 Multi-Tenant DB   |     |   Redis 7 In-Memory Store     |
|   - B-Tree Compound Indexes       |     |   - BullMQ Notification Queue |
|   - Soft Deletes (deleted_at)     |     |   - 5s Deduplication Locks    |
|   - Generated GIN tsvector (FTS)  |     |   - IP Rate Limiting Counters |
+-----------------------------------+     +---------------+---------------+
                                                          |
                                                  Consume / Retry
                                                          v
                                          +-------------------------------+
                                          |        BACKGROUND WORKER      |
                                          |   BullMQ Worker Process       |
                                          |   - 3 Retries (1s -> 2s -> 4s)|
                                          |   - Dead-Letter Queue (DLQ)   |
                                          |   - Global Limit: 50 mail/min |
                                          +-------------------------------+
```

---

## 3. Core Architectural Decisions

### 3.1 Multi-Tenant Isolation & IDOR Defense
- **JWT Identity Provider**: User identity and primary organization ID (`org_id`) are cryptographically sealed inside JWT access tokens with a 15-minute TTL.
- **Strict Query Scoping**: All service-layer database operations programmatically inject `WHERE org_id = req.user.org_id`.
- **Zero Client Trust**: Any client-provided `org_id` in request bodies, headers, or query strings is discarded.
- **Strict 403 Response**: When an authenticated user attempts to access a resource (project, task, comment) belonging to another organization, the API returns an immediate `403 Forbidden` with code `CROSS_TENANT_ACCESS_DENIED`, leaking zero metadata about the existence of the foreign resource.

### 3.2 Database Schema & Indexing Strategy
- **Enums**: Native PostgreSQL enums (`task_status`, `task_priority`, `user_role`).
- **Foreign Keys**:
  - `projects` -> `organizations`: `ON DELETE RESTRICT` (prevents accidental cascade drops of tenant workspaces).
  - `tasks` -> `projects`: `ON DELETE CASCADE` (deleting project cascades to child tasks).
  - `task_assignments` -> `tasks`: `ON DELETE CASCADE`, `users`: `ON DELETE RESTRICT` (protects audit trail).
  - `refresh_tokens` -> `users`: `ON DELETE CASCADE`.
- **Indexing Matrix**:
  - `idx_projects_org_deleted`: Compound index on `(org_id, deleted_at)`.
  - `idx_tasks_project_status_deleted`: Compound index on `(project_id, status, deleted_at)`.
  - `idx_tasks_project_due_date`: Compound index on `(project_id, due_date)`.
  - `idx_tasks_search_vector`: GIN index on generated `tsvector` column for full-text search across `title` and `description`.
- **Soft Deletes**: Implemented via nullable `deleted_at` timestamp across projects and tasks.

### 3.3 Background Jobs & Asynchronous Consistency
- **Queue Engine**: BullMQ backed by Redis.
- **Consistency Guarantee**: Task assignments are committed to PostgreSQL prior to queue emission. If Redis enqueue fails, the operation is caught and recorded without corrupting relational integrity.
- **Retry Policy**: 3 automatic attempts with exponential backoff (`1s → 2s → 4s`).
- **Dead-Letter Queue (DLQ)**: Jobs failing after 3 retries transition to `failed` and are preserved in Redis DLQ for inspection.
- **Deduplication**: 5-second Redis lock key `dedup:assign:<task_id>:<user_id>` prevents duplicate email storms.
- **Rate Limiter**: BullMQ worker-level rate limiter capped at 50 emails/minute.

### 3.4 Session Security & Refresh Token Rotation
- **Password Hashing**: Bcrypt with cost factor 12.
- **Token Rotation**: 7-day refresh tokens generated with 40-byte cryptographically secure random bytes, hashed via SHA-256 before database insertion. On every refresh, the old token is revoked (`revoked_at = NOW()`) and a fresh token pair is issued.
- **Global Invalidation**: `POST /auth/logout-all` revokes all active sessions for a user across all devices.
