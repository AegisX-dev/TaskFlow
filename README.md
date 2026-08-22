# TaskFlow — Multi-Tenant Backend & Interactive Showcase

[![GitHub Repository](https://img.shields.io/badge/GitHub-Repository-5e6ad2?style=flat&logo=github)](https://github.com/AegisX-dev/TaskFlow)
[![Tests Passing](https://img.shields.io/badge/Jest-33%20Passed-27a644?style=flat&logo=jest)](https://github.com/AegisX-dev/TaskFlow)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?style=flat&logo=typescript)](https://github.com/AegisX-dev/TaskFlow)
[![Fastify](https://img.shields.io/badge/Fastify-5.2-black?style=flat&logo=fastify)](https://github.com/AegisX-dev/TaskFlow)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=flat&logo=postgresql)](https://github.com/AegisX-dev/TaskFlow)
[![Redis & BullMQ](https://img.shields.io/badge/Redis-BullMQ-dc382d?style=flat&logo=redis)](https://github.com/AegisX-dev/TaskFlow)

TaskFlow is a production-grade multi-tenant project management platform engineered with **Node.js (Fastify) + TypeScript**, **PostgreSQL 16 (Drizzle ORM)**, **Redis 7 + BullMQ**, and a **Next.js 15 (App Router)** frontend showcase in Linear's design system.

**Repository:** [https://github.com/AegisX-dev/TaskFlow](https://github.com/AegisX-dev/TaskFlow)

---

## Architecture & Key Features

- **Multi-Tenant Logical Isolation**: Organization context (`org_id`) derived exclusively from verified JWT access tokens (15m TTL). Client-provided `org_id` values are discarded. Service-layer queries are strictly scoped. Cross-tenant access returns `403 Forbidden` with zero metadata leakage.
- **Asynchronous Background Job Pipeline**: BullMQ queue with Redis processing task assignment emails. Built-in 3x exponential backoffs (`1s → 2s → 4s`), Dead-Letter Queue (DLQ) state persistence, 5-second assignment deduplication lock, and 50 emails/min rate limiter.
- **PostgreSQL Data Modeling & Indexing**: Drizzle ORM migrations with up/down support. Generated PostgreSQL `tsvector` column with GIN index for high-speed full-text search. Soft deletes via `deleted_at` across projects and tasks.
- **Security & Session Hardening**: Bcrypt cost factor 12, SHA-256 hashed refresh tokens (7-day TTL) with rotation and multi-device revocation (`POST /auth/logout-all`). Tiered Redis rate limiters on auth (10 req/min/IP) and REST endpoints (100 req/min/IP).
- **Interactive Reviewer Showcase (Next.js 15)**: One-click persona switcher across 2 organizations and 5 users, live IDOR cross-tenant attack simulator, real-time BullMQ job monitor polling `GET /jobs/:id`, Kanban board with optimistic updates, and embedded Swagger documentation.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Language & Runtime** | Node.js 22+, TypeScript 5.7+ |
| **API Framework** | Fastify 5 (with Helmet, Compress, Rate-Limit, Swagger UI) |
| **Database & ORM** | PostgreSQL 16 Alpine, Drizzle ORM |
| **Queue & Worker** | Redis 7 Alpine, BullMQ 5 |
| **Frontend Showcase** | Next.js 15 App Router, React 19, Tailwind CSS, TanStack Query |
| **Testing** | Jest 29, ts-jest, Supertest, HTML Coverage Reporter |
| **Containerization** | Docker, Docker Compose |

---

## Quick Start (One-Command Launch)

Start all services (PostgreSQL, Redis, API, Worker, Next.js Web App) via Docker Compose:

```bash
docker compose up --build
```

- **Frontend Showcase**: [http://localhost:3000](http://localhost:3000)
- **Interactive OpenAPI (Swagger) Docs**: [http://localhost:4000/docs](http://localhost:4000/docs)
- **API Health Endpoint**: [http://localhost:4000/health](http://localhost:4000/health)

---

## Local Development (Without Docker)

### Prerequisites
- Node.js v20+
- pnpm v9+
- Docker running for PostgreSQL and Redis

### Step 1: Start PostgreSQL & Redis
```bash
docker compose up -d postgres redis
```

### Step 2: Install Dependencies & Build Packages
```bash
pnpm install
pnpm --filter @taskflow/shared build
```

### Step 3: Run Database Migrations & Seed Data
```bash
pnpm --filter @taskflow/api db:migrate
pnpm --filter @taskflow/api db:seed
```

### Step 4: Start Services in Parallel
```bash
pnpm run dev
```

---

## Pre-Seeded Evaluation Accounts

The database seeds automatically provision 2 organizations and 5 users:

| Email | Password | Organization | Role | Description |
| :--- | :--- | :--- | :--- | :--- |
| `admin@acme.com` | `Password123!` | Acme Corporation | `org_admin` | Full admin control over Org 1 |
| `bob@acme.com` | `Password123!` | Acme Corporation | `member` | Org 1 Member (Cannot delete projects) |
| `admin@cyberdyne.com` | `Password123!` | CyberDyne Systems | `org_admin` | Full admin control over Org 2 |
| `dave@cyberdyne.com` | `Password123!` | CyberDyne Systems | `member` | Org 2 Member |
| `eve@freelance.com` | `Password123!` | Acme & CyberDyne | `member` | Cross-organization collaborator |

---

## Running Automated Tests & Coverage

Execute the complete test suite with Jest:

```bash
pnpm --filter @taskflow/api test:coverage
```

### Test Suite Highlights:
- **Unit Tests**: Bcrypt cost 12 hashing, SHA-256 token verification, Zod input validation, pagination limits & cursor helpers.
- **Integration Tests**: Full auth flow, refresh token rotation, task CRUD & filtering, cross-tenant 403 isolation, BullMQ job enqueueing, and 5-second deduplication locks.

---

## API Collections

Ready-to-import API collections are included in `/docs`:
- **Postman Collection**: [`docs/taskflow.postman_collection.json`](docs/taskflow.postman_collection.json)
- **Bruno Collection**: [`docs/bruno/`](docs/bruno/)
- **Architecture Spec**: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
