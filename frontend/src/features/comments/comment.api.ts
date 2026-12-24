import { api } from '../../lib/api';
import type { ApiSuccess } from '../../types/api.types';
import type { TaskCommentDto } from './comment.types';

export async function listTaskCommentsApi(taskId: string): Promise<TaskCommentDto[]> {
  const res = await api.get<ApiSuccess<{ comments: TaskCommentDto[] }>>(
    `/tasks/${taskId}/comments`,
  );
  return res.data.data.comments;
}

export async function createTaskCommentApi(
  taskId: string,
  body: string,
): Promise<TaskCommentDto> {
  const res = await api.post<ApiSuccess<{ comment: TaskCommentDto }>>(
    `/tasks/${taskId}/comments`,
    { body },
  );
  return res.data.data.comment;
}

export async function deleteTaskCommentApi(
  commentId: string,
): Promise<{ id: string; taskId: string; boardId: string }> {
  const res = await api.delete<ApiSuccess<{ id: string; taskId: string; boardId: string }>>(
    `/comments/${commentId}`,
  );
  return res.data.data;
}
