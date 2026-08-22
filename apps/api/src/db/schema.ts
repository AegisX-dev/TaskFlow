import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  pgEnum,
  index,
  uniqueIndex,
  customType,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ============================================================================
// PostgreSQL Enums
// ============================================================================

export const taskStatusEnum = pgEnum('task_status', [
  'todo',
  'in_progress',
  'review',
  'done',
]);

export const taskPriorityEnum = pgEnum('task_priority', [
  'low',
  'medium',
  'high',
  'urgent',
]);

export const userRoleEnum = pgEnum('user_role', [
  'org_admin',
  'member',
]);

// Custom tsvector type for PostgreSQL full-text search
const tsvector = customType<{ data: string }>({
  dataType() {
    return 'tsvector';
  },
});

// ============================================================================
// 1. Users Table
// ============================================================================
export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    fullName: varchar('full_name', { length: 100 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    // Index on email for rapid login lookups
    uniqueIndex('idx_users_email').on(table.email),
  ]
);

// ============================================================================
// 2. Organizations Table
// ============================================================================
export const organizations = pgTable(
  'organizations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    slug: varchar('slug', { length: 100 }).notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('idx_orgs_slug').on(table.slug),
  ]
);

// ============================================================================
// 3. Organization Members Table (Tenant Membership & RBAC)
// FK: org_id -> organizations (RESTRICT: cannot drop org while members exist)
// FK: user_id -> users (CASCADE: user deletion removes membership)
// ============================================================================
export const orgMembers = pgTable(
  'org_members',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orgId: uuid('org_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: userRoleEnum('role').default('member').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    // Fast lookup for user membership in an organization
    uniqueIndex('idx_org_members_org_user').on(table.orgId, table.userId),
    // Fast lookup to list all organizations a user belongs to
    index('idx_org_members_user_id').on(table.userId),
  ]
);

// ============================================================================
// 4. Refresh Tokens Table (Auth Session & Token Rotation)
// FK: user_id -> users (CASCADE: user deletion invalidates all sessions)
// ============================================================================
export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 255 }).notNull().unique(),
    deviceInfo: varchar('device_info', { length: 255 }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    // Token lookup during refresh flow
    uniqueIndex('idx_refresh_tokens_hash').on(table.tokenHash),
    // Token revocation and logout-all lookup by user
    index('idx_refresh_tokens_user_id').on(table.userId),
  ]
);

// ============================================================================
// 5. Projects Table
// FK: org_id -> organizations (RESTRICT: organization cannot be dropped if active projects exist)
// Features: Soft delete via deleted_at
// ============================================================================
export const projects = pgTable(
  'projects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orgId: uuid('org_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    name: varchar('name', { length: 150 }).notNull(),
    description: text('description'),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    // Fast tenant-level project filtering excluding soft-deleted rows
    index('idx_projects_org_deleted').on(table.orgId, table.deletedAt),
  ]
);

// ============================================================================
// 6. Tasks Table
// FK: project_id -> projects (CASCADE: deleting project deletes all nested tasks)
// FK: org_id -> organizations (RESTRICT: tenant scoping)
// Features: Soft delete (deleted_at), Full-text search (search_vector)
// ============================================================================
export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    orgId: uuid('org_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    status: taskStatusEnum('status').default('todo').notNull(),
    priority: taskPriorityEnum('priority').default('medium').notNull(),
    dueDate: timestamp('due_date', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    searchVector: tsvector('search_vector'),
  },
  (table) => [
    // Primary query path: Filter tasks by project, status and exclude soft-deleted
    index('idx_tasks_project_status_deleted').on(table.projectId, table.status, table.deletedAt),
    // Tenant-level queries and IDOR guard checks
    index('idx_tasks_org_deleted').on(table.orgId, table.deletedAt),
    // Due date range filtering
    index('idx_tasks_project_due_date').on(table.projectId, table.dueDate),
    // Priority filtering
    index('idx_tasks_project_priority').on(table.projectId, table.priority),
    // Full-text search GIN index
    index('idx_tasks_search_vector').using('gin', table.searchVector),
  ]
);

// ============================================================================
// 7. Task Assignments Table (Many-to-Many Task <-> Users)
// FK: task_id -> tasks (CASCADE: task removal deletes assignments)
// FK: user_id -> users (RESTRICT: prevent deleting user while assigned to tasks)
// FK: org_id -> organizations (RESTRICT: multi-tenant boundary validation)
// ============================================================================
export const taskAssignments = pgTable(
  'task_assignments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    orgId: uuid('org_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    // Prevent duplicate assignments of same user to same task
    uniqueIndex('idx_task_assign_unique').on(table.taskId, table.userId),
    // Rapid lookup of tasks assigned to a specific user
    index('idx_task_assign_user').on(table.userId, table.orgId),
  ]
);

// ============================================================================
// 8. Comments Table
// FK: task_id -> tasks (CASCADE: task removal deletes comments)
// FK: user_id -> users (RESTRICT: preserve audit trail / author)
// ============================================================================
export const comments = pgTable(
  'comments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    content: text('content').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    // Fast chronological retrieval of comments for a task
    index('idx_comments_task_created').on(table.taskId, table.createdAt),
  ]
);

// ============================================================================
// Relations
// ============================================================================

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(orgMembers),
  refreshTokens: many(refreshTokens),
  assignments: many(taskAssignments),
  comments: many(comments),
}));

export const organizationsRelations = relations(organizations, ({ many }) => ({
  members: many(orgMembers),
  projects: many(projects),
  tasks: many(tasks),
}));

export const orgMembersRelations = relations(orgMembers, ({ one }) => ({
  organization: one(organizations, {
    fields: [orgMembers.orgId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [orgMembers.userId],
    references: [users.id],
  }),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [projects.orgId],
    references: [organizations.id],
  }),
  tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  project: one(projects, {
    fields: [tasks.projectId],
    references: [projects.id],
  }),
  organization: one(organizations, {
    fields: [tasks.orgId],
    references: [organizations.id],
  }),
  assignments: many(taskAssignments),
  comments: many(comments),
}));

export const taskAssignmentsRelations = relations(taskAssignments, ({ one }) => ({
  task: one(tasks, {
    fields: [taskAssignments.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [taskAssignments.userId],
    references: [users.id],
  }),
  organization: one(organizations, {
    fields: [taskAssignments.orgId],
    references: [organizations.id],
  }),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  task: one(tasks, {
    fields: [comments.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
}));
