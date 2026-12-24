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
import type { TaskPriority, TaskStatus } from '../../constants/enums';
import type { MoveTaskInput, TaskDto, TaskFilters } from './task.types';

export const tasksKeys = {
  all: ['tasks'] as const,
  lists: ['tasks', 'list'] as const,
  list: (filters: TaskFilters) => ['tasks', 'list', filters] as const,
  summary: ['dashboard', 'summary'] as const,
};

function computeOptimisticPosition(
  tasks: TaskDto[],
  taskId: string,
  input: MoveTaskInput,
): number {
  const siblings = tasks.filter(
    (t) => t.boardId === input.targetBoardId && t.id !== taskId,
  );
  const after = input.afterTaskId ? siblings.find((t) => t.id === input.afterTaskId) : undefined;
  const before = input.beforeTaskId ? siblings.find((t) => t.id === input.beforeTaskId) : undefined;

  if (after && before) return (after.position + before.position) / 2;
  if (after) return after.position + 1000;
  if (before) return before.position - 1000;
  return 1000;
}

function restoreTaskSnapshots(
  queryClient: ReturnType<typeof useQueryClient>,
  snapshots: Array<[readonly unknown[], TaskDto[] | undefined]>,
) {
  for (const [key, data] of snapshots) {
    queryClient.setQueryData(key, data);
  }
}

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
    // Optimistically patch task in cache so status/priority drags feel instant.
    onMutate: async ({ taskId, payload }) => {
      await queryClient.cancelQueries({ queryKey: tasksKeys.lists });
      const snapshots = queryClient.getQueriesData<TaskDto[]>({ queryKey: tasksKeys.lists });

      queryClient.setQueriesData<TaskDto[]>({ queryKey: tasksKeys.lists }, (old) => {
        if (!old) return old;
        return old.map((task) => {
          if (task.id !== taskId) return task;
          return {
            ...task,
            ...(payload.title !== undefined ? { title: payload.title } : {}),
            ...(payload.description !== undefined ? { description: payload.description } : {}),
            ...(payload.priority !== undefined ? { priority: payload.priority as TaskPriority } : {}),
            ...(payload.status !== undefined ? { status: payload.status as TaskStatus } : {}),
            ...(payload.dueDate !== undefined ? { dueDate: payload.dueDate } : {}),
          };
        });
      });

      return { snapshots };
    },
    onError: (err, _vars, context) => {
      if (context?.snapshots) restoreTaskSnapshots(queryClient, context.snapshots);
      toast.error(getApiErrorMessage(err));
    },
    onSettled: () => {
      invalidateTaskRelated(queryClient);
    },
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
    // Optimistically move/reorder card in cache before the API responds.
    onMutate: async ({ taskId, input }) => {
      await queryClient.cancelQueries({ queryKey: tasksKeys.lists });
      const snapshots = queryClient.getQueriesData<TaskDto[]>({ queryKey: tasksKeys.lists });

      queryClient.setQueriesData<TaskDto[]>({ queryKey: tasksKeys.lists }, (old) => {
        if (!old) return old;
        const nextPosition = computeOptimisticPosition(old, taskId, input);
        return old
          .map((task) => {
            if (task.id !== taskId) return task;
            return {
              ...task,
              boardId: input.targetBoardId,
              position: nextPosition,
              ...(input.status !== undefined ? { status: input.status } : {}),
            };
          })
          .sort((a, b) => a.position - b.position);
      });

      return { snapshots };
    },
    onError: (err, _vars, context) => {
      if (context?.snapshots) restoreTaskSnapshots(queryClient, context.snapshots);
      toast.error(getApiErrorMessage(err));
    },
    onSettled: () => {
      invalidateTaskRelated(queryClient);
    },
  });
}
