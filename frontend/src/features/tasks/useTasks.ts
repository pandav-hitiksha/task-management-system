import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '../../lib/api';
import { boardsKeys } from '../boards/useBoards';
import {
  bulkUpdateTasksApi,
  createTaskApi,
  deleteTaskApi,
  getDashboardSummaryApi,
  listTasksApi,
  moveTaskApi,
  updateTaskApi,
  type CreateTaskPayload,
} from './task.api';
import type { MoveTaskInput, TaskFilters } from './task.types';

export const tasksKeys = {
  all: ['tasks'] as const,
  list: (filters: TaskFilters) => ['tasks', 'list', filters] as const,
  summary: ['dashboard', 'summary'] as const,
};

export function useTasks(filters: TaskFilters = {}, enabled = true) {
  return useQuery({
    queryKey: tasksKeys.list(filters),
    queryFn: () => listTasksApi(filters),
    enabled,
  });
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: tasksKeys.summary,
    queryFn: getDashboardSummaryApi,
  });
}

function invalidateTaskRelated(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: tasksKeys.all });
  void queryClient.invalidateQueries({ queryKey: tasksKeys.summary });
  void queryClient.invalidateQueries({ queryKey: boardsKeys.all });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ boardId, payload }: { boardId: string; payload: CreateTaskPayload }) =>
      createTaskApi(boardId, payload),
    onSuccess: () => {
      invalidateTaskRelated(queryClient);
      toast.success('Task created');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, payload }: { taskId: string; payload: Partial<CreateTaskPayload> }) =>
      updateTaskApi(taskId, payload),
    onSuccess: () => {
      invalidateTaskRelated(queryClient);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => deleteTaskApi(taskId),
    onSuccess: () => {
      invalidateTaskRelated(queryClient);
      toast.success('Task deleted');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useBulkUpdateTasks() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { taskIds: string[]; status?: number; priority?: number }) =>
      bulkUpdateTasksApi(payload),
    onSuccess: ({ updatedCount }) => {
      invalidateTaskRelated(queryClient);
      toast.success(`Updated ${updatedCount} task${updatedCount === 1 ? '' : 's'}`);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useMoveTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: MoveTaskInput }) =>
      moveTaskApi(taskId, input),
    onSuccess: () => {
      invalidateTaskRelated(queryClient);
    },
    onError: (err) => {
      invalidateTaskRelated(queryClient);
      toast.error(getApiErrorMessage(err));
    },
  });
}
