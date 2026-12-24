import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '../../lib/api';
import { tasksKeys } from '../tasks/useTasks';
import {
  deleteTimeEntryApi,
  getTimeReportApi,
  listActiveTimersApi,
  listTaskTimeEntriesApi,
  startTaskTimerApi,
  stopTaskTimerApi,
} from './time.api';

export const timeKeys = {
  active: ['time-entries', 'active'] as const,
  byTask: (taskId: string) => ['tasks', taskId, 'time-entries'] as const,
  report: (params: { boardId?: string; from?: string; to?: string }) =>
    ['reports', 'time', params] as const,
};

export function useActiveTimers(enabled = true) {
  return useQuery({
    queryKey: timeKeys.active,
    queryFn: listActiveTimersApi,
    enabled,
  });
}

export function useTaskTimeEntries(taskId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: timeKeys.byTask(taskId ?? ''),
    queryFn: () => listTaskTimeEntriesApi(taskId!),
    enabled: Boolean(taskId && enabled),
  });
}

export function useTimeReport(
  params: { boardId?: string; from?: string; to?: string },
  enabled = true,
) {
  return useQuery({
    queryKey: timeKeys.report(params),
    queryFn: () => getTimeReportApi(params),
    enabled: Boolean(enabled && params.from && params.to),
  });
}

function useInvalidateTimeCaches(taskId: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: timeKeys.active });
    void queryClient.invalidateQueries({ queryKey: timeKeys.byTask(taskId) });
    void queryClient.invalidateQueries({ queryKey: tasksKeys.all });
    void queryClient.invalidateQueries({ queryKey: ['reports', 'time'] });
  };
}

export function useStartTimer(taskId: string) {
  const invalidate = useInvalidateTimeCaches(taskId);
  return useMutation({
    mutationFn: (note?: string) => startTaskTimerApi(taskId, note),
    onSuccess: () => {
      invalidate();
      toast.success('Timer started');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useStopTimer(taskId: string) {
  const invalidate = useInvalidateTimeCaches(taskId);
  return useMutation({
    mutationFn: () => stopTaskTimerApi(taskId),
    onSuccess: () => {
      invalidate();
      toast.success('Timer stopped & logged');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useStopAnyTimer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => stopTaskTimerApi(taskId),
    onSuccess: (_entry, taskId) => {
      void queryClient.invalidateQueries({ queryKey: timeKeys.active });
      void queryClient.invalidateQueries({ queryKey: timeKeys.byTask(taskId) });
      void queryClient.invalidateQueries({ queryKey: tasksKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['reports', 'time'] });
      toast.success('Timer stopped & logged');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useDeleteTimeEntry(taskId: string) {
  const invalidate = useInvalidateTimeCaches(taskId);
  return useMutation({
    mutationFn: (entryId: string) => deleteTimeEntryApi(entryId),
    onSuccess: () => {
      invalidate();
      toast.success('Time entry removed');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}
