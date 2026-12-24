import type { TeamRole } from '../../constants/enums';
import { api } from '../../lib/api';
import type { ApiSuccess } from '../../types/api.types';

export interface WorkspaceTeamMemberDto {
  userId: string;
  name: string;
  email: string;
  teamRole?: TeamRole;
  avatarUrl: string | null;
  boards: { id: string; name: string; color: string }[];
  activeTasks: number;
  completedTasks: number;
  overdueTasks: number;
  totalTimeSeconds: number;
}

export interface ActivityFeedItemDto {
  id: string;
  kind: 'task' | 'comment' | 'timer' | 'member';
  title: string;
  description: string;
  boardId: string;
  boardName: string;
  boardColor: string;
  actor: { id: string; name: string; avatarUrl: string | null } | null;
  timestamp: string;
}

export interface TimesheetRowDto {
  id: string;
  taskId: string;
  taskTitle: string;
  boardId: string;
  boardName: string;
  boardColor: string;
  userId: string;
  user: { id: string; name: string; avatarUrl: string | null } | null;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
  note: string;
  isRunning: boolean;
}

export async function getWorkspaceTeamApi(): Promise<WorkspaceTeamMemberDto[]> {
  const res = await api.get<ApiSuccess<{ members: WorkspaceTeamMemberDto[] }>>(
    '/workspace/team',
  );
  return res.data.data.members;
}

export async function getWorkspaceActivityApi(params?: {
  boardId?: string;
  limit?: number;
}): Promise<ActivityFeedItemDto[]> {
  const res = await api.get<ApiSuccess<{ items: ActivityFeedItemDto[] }>>(
    '/workspace/activity',
    { params },
  );
  return res.data.data.items;
}

export async function listTimesheetApi(params?: {
  boardId?: string;
  from?: string;
  to?: string;
  limit?: number;
}): Promise<{ entries: TimesheetRowDto[]; totalSeconds: number }> {
  const res = await api.get<
    ApiSuccess<{ entries: TimesheetRowDto[]; totalSeconds: number }>
  >('/time-entries', { params });
  return res.data.data;
}
