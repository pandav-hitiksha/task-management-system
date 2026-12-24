import type { DueDateFilter, TaskPriority, TaskStatus } from '../../constants/enums';

export interface TaskAssigneeSummary {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface TaskDto {
  id: string;
  boardId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  assigneeId: string | null;
  assignee: TaskAssigneeSummary | null;
  assigneeIds: string[];
  assignees: TaskAssigneeSummary[];
  position: number;
  totalTimeSeconds?: number;
  hasActiveTimer?: boolean;
  createdBy: string;
  createdByUser?: TaskAssigneeSummary | null;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskFilters {
  boardId?: string;
  search?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  dueDate?: DueDateFilter;
  assigneeId?: string;
}

export interface MoveTaskInput {
  targetBoardId: string;
  beforeTaskId?: string | null;
  afterTaskId?: string | null;
  status?: TaskStatus;
}

export interface DashboardSummary {
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  dueTodayTasks: number;
  inProgressTasks: number;
  completionRate: number;
  byPriority: Record<TaskPriority, number>;
  byStatus: Record<TaskStatus, number>;
}
