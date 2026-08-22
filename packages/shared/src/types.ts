export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type UserRole = 'org_admin' | 'member';
export type JobStatus = 'pending' | 'active' | 'completed' | 'failed';

export interface User {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrgMember {
  id: string;
  orgId: string;
  userId: string;
  role: UserRole;
  createdAt: string;
  user?: User;
}

export interface Project {
  id: string;
  orgId: string;
  name: string;
  description: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  taskCounts?: Record<TaskStatus, number>;
}

export interface TaskAssignment {
  id: string;
  taskId: string;
  userId: string;
  orgId: string;
  assignedAt: string;
  user?: {
    id: string;
    email: string;
    fullName: string;
  };
}

export interface TaskComment {
  id: string;
  taskId: string;
  userId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    email: string;
    fullName: string;
  };
}

export interface Task {
  id: string;
  projectId: string;
  orgId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  assignments?: TaskAssignment[];
  comments?: TaskComment[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface AuthUserContext {
  userId: string;
  email: string;
  fullName: string;
  orgId: string;
  orgName: string;
  role: UserRole;
}

export interface AuthResponse {
  user: AuthUserContext;
  tokens: AuthTokens;
}

export interface JwtPayload {
  userId: string;
  orgId: string;
  role: UserRole;
  email: string;
}

export interface OffsetPaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface CursorPaginatedResponse<T> {
  data: T[];
  next_cursor: string | null;
}

export interface ApiErrorResponse {
  error: string;
  code: string;
  details?: Record<string, unknown> | Array<unknown>;
}

export interface JobResponse {
  id: string;
  status: JobStatus;
  data: {
    taskId: string;
    userId: string;
    userEmail?: string;
    taskTitle?: string;
    assignedBy?: string;
    timestamp?: string;
  };
  attemptsMade: number;
  failedReason: string | null;
  processedOn: number | null;
  finishedOn: number | null;
  createdAt?: number;
}
