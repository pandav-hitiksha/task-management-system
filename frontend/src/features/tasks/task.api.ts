import { DueDateFilter } from '../../constants/enums';
import { api } from '../../lib/api';
import type { ApiSuccess } from '../../types/api.types';
import type {
  DashboardSummary,
  MoveTaskInput,
  TaskDto,
  TaskFilters,
} from './task.types';

export interface CreateTaskPayload {
  title: string;
  description?: string;
  priority: number;
  status: number;
  dueDate?: string | null;
  assigneeId?: string | null;
  assigneeIds?: string[];
}

export async function listTasksApi(filters: TaskFilters = {}): Promise<TaskDto[]> {
  const params: Record<string, string | number> = {};
  if (filters.boardId) params.boardId = filters.boardId;
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.priority) params.priority = filters.priority;
  if (filters.status) params.status = filters.status;
  if (filters.assigneeId) params.assigneeId = filters.assigneeId;
  if (filters.dueDate !== undefined && filters.dueDate !== DueDateFilter.ALL) {
    params.dueDate = filters.dueDate;
  }

  const res = await api.get<ApiSuccess<{ tasks: TaskDto[] }>>('/tasks', { params });
  return res.data.data.tasks;
}

export async function createTaskApi(
  boardId: string,
  payload: CreateTaskPayload,
): Promise<TaskDto> {
  const res = await api.post<ApiSuccess<{ task: TaskDto }>>(
    `/boards/${boardId}/tasks`,
    payload,
  );
  return res.data.data.task;
}

export async function updateTaskApi(
  taskId: string,
  payload: Partial<CreateTaskPayload>,
): Promise<TaskDto> {
  const res = await api.patch<ApiSuccess<{ task: TaskDto }>>(`/tasks/${taskId}`, payload);
  return res.data.data.task;
}

export async function deleteTaskApi(
  taskId: string,
): Promise<{ id: string; boardId: string }> {
  const res = await api.delete<ApiSuccess<{ id: string; boardId: string }>>(
    `/tasks/${taskId}`,
  );
  return res.data.data;
}

export async function bulkUpdateTasksApi(payload: {
  taskIds: string[];
  status?: number;
  priority?: number;
}): Promise<{ updatedCount: number; taskIds: string[] }> {
  const res = await api.patch<ApiSuccess<{ updatedCount: number; taskIds: string[] }>>(
    '/tasks/bulk',
    payload,
  );
  return res.data.data;
}

export async function moveTaskApi(
  taskId: string,
  input: MoveTaskInput,
): Promise<TaskDto> {
  const res = await api.patch<ApiSuccess<{ task: TaskDto }>>(
    `/tasks/${taskId}/move`,
    input,
  );
  return res.data.data.task;
}

export async function getDashboardSummaryApi(): Promise<DashboardSummary> {
  const res = await api.get<ApiSuccess<{ summary: DashboardSummary }>>('/dashboard/summary');
  return res.data.data.summary;
}
