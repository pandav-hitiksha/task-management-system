import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '../../lib/api';
import {
  createTaskCommentApi,
  deleteTaskCommentApi,
  listTaskCommentsApi,
} from './comment.api';

export const commentsKeys = {
  byTask: (taskId: string) => ['tasks', taskId, 'comments'] as const,
};

export function useTaskComments(taskId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: commentsKeys.byTask(taskId ?? ''),
    queryFn: () => listTaskCommentsApi(taskId!),
    enabled: Boolean(taskId && enabled),
  });
}

export function useCreateComment(taskId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => createTaskCommentApi(taskId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: commentsKeys.byTask(taskId) });
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useDeleteComment(taskId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => deleteTaskCommentApi(commentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: commentsKeys.byTask(taskId) });
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}
