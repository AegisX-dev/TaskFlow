import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES, USER_ROLES } from './constants.js';

// Auth Schemas
export const registerSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  organizationName: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(100),
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
}).strict();

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
}).strict();

export const logoutSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
}).strict();

// Project Schemas
export const createProjectSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required').max(150),
  description: z.string().trim().max(1000).optional().nullable(),
}).strict();

export const updateProjectSchema = z.object({
  name: z.string().trim().min(1, 'Project name cannot be empty').max(150).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
}).strict();

// Task Schemas
export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(255),
  description: z.string().trim().max(5000).optional().nullable(),
  status: z.enum(TASK_STATUSES).default('todo'),
  priority: z.enum(TASK_PRIORITIES).default('medium'),
  dueDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}(T.*)?$/)).optional().nullable(),
  assignedUserIds: z.array(z.string().uuid()).optional(),
}).strict();

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title cannot be empty').max(255).optional(),
  description: z.string().trim().max(5000).optional().nullable(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  dueDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}(T.*)?$/)).optional().nullable(),
}).strict();

export const bulkUpdateTaskStatusSchema = z.object({
  taskIds: z.array(z.string().uuid()).min(1, 'At least one task ID required').max(100),
  status: z.enum(TASK_STATUSES),
}).strict();

export const assignTaskSchema = z.object({
  userId: z.string().uuid('Invalid user ID'),
}).strict();

// Comment Schemas
export const createCommentSchema = z.object({
  content: z.string().trim().min(1, 'Comment cannot be empty').max(2000),
}).strict();

// Query Filters & Pagination Schemas
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  cursor: z.string().optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  assigneeId: z.string().uuid().optional(),
  dueDateStart: z.string().optional(),
  dueDateEnd: z.string().optional(),
  search: z.string().trim().max(100).optional(),
  sortBy: z.enum(['created_at', 'due_date', 'priority', 'status', 'title']).default('created_at'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// Organization Member Schemas
export const addOrgMemberSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  role: z.enum(USER_ROLES).default('member'),
}).strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type BulkUpdateTaskStatusInput = z.infer<typeof bulkUpdateTaskStatusSchema>;
export type AssignTaskInput = z.infer<typeof assignTaskSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type PaginationQueryInput = z.infer<typeof paginationQuerySchema>;
