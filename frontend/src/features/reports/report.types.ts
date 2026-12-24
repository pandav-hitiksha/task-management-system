import type { TaskPriority, TaskStatus } from '../../constants/enums';

export interface ReportSummary {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  inReviewTasks: number;
  todoTasks: number;
  overdueTasks: number;
  unassignedTasks: number;
  completionRate: number;
}

export interface DailyTrendPoint {
  date: string;
  created: number;
  completed: number;
}

export interface StatusBreakdownPoint {
  status: TaskStatus;
  count: number;
}

export interface PriorityBreakdownPoint {
  priority: TaskPriority;
  count: number;
}

export interface AssigneeWorkloadRow {
  userId: string | null;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  total: number;
  todo: number;
  inProgress: number;
  inReview: number;
  completed: number;
  overdue: number;
  completionRate: number;
}

export interface BoardBreakdownRow {
  boardId: string;
  name: string;
  color: string;
  total: number;
  completed: number;
  overdue: number;
  completionRate: number;
}

export interface AnalyticsReportDto {
  range: { from: string; to: string; days: number };
  scope: { boardId: string | null; boardName: string | null };
  summary: ReportSummary;
  dailyTrend: DailyTrendPoint[];
  byStatus: StatusBreakdownPoint[];
  byPriority: PriorityBreakdownPoint[];
  byAssignee: AssigneeWorkloadRow[];
  byBoard: BoardBreakdownRow[];
}

export interface ReportQueryParams {
  boardId?: string;
  from: string;
  to: string;
}
