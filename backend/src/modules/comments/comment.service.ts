import { BoardPermission, BoardRole, NotificationType } from '../../constants/enums.js';
import { TaskModel } from '../../models/task.model.js';
import {
  TaskCommentModel,
  type ITaskComment,
} from '../../models/taskComment.model.js';
import { UserModel } from '../../models/user.model.js';
import { SocketEvent } from '../../realtime/events.js';
import { emitToBoard } from '../../realtime/socket.js';
import { AppError } from '../../utils/AppError.js';
import { requireBoardPermission } from '../boards/board.access.js';
import { createNotifications } from '../notifications/notification.service.js';
import type { CreateCommentInput } from './comment.schema.js';

export interface TaskCommentDto {
  id: string;
  taskId: string;
  boardId: string;
  authorId: string;
  author: { id: string; name: string; avatarUrl: string | null };
  body: string;
  createdAt: string;
}

async function hydrateAuthors(authorIds: string[]) {
  const uniqueIds = [...new Set(authorIds)];
  const map = new Map<string, { id: string; name: string; avatarUrl: string | null }>();
  if (uniqueIds.length === 0) return map;

  const users = await UserModel.find({ _id: { $in: uniqueIds } })
    .select('name avatarUrl')
    .lean();
  for (const u of users) {
    map.set(u._id.toString(), {
      id: u._id.toString(),
      name: u.name,
      avatarUrl: u.avatarUrl ?? null,
    });
  }
  return map;
}

function toCommentDto(
  doc: ITaskComment,
  authorMap: Map<string, { id: string; name: string; avatarUrl: string | null }>,
): TaskCommentDto {
  const authorId = doc.authorId.toString();
  return {
    id: doc._id.toString(),
    taskId: doc.taskId.toString(),
    boardId: doc.boardId.toString(),
    authorId,
    author: authorMap.get(authorId) ?? { id: authorId, name: 'Member', avatarUrl: null },
    body: doc.body,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function listTaskComments(
  taskId: string,
  userId: string,
): Promise<TaskCommentDto[]> {
  const task = await TaskModel.findById(taskId).select('boardId').lean();
  if (!task) throw AppError.notFound('Task not found');

  await requireBoardPermission(
    task.boardId.toString(),
    userId,
    BoardPermission.VIEW_BOARD,
  );

  const docs = await TaskCommentModel.find({ taskId }).sort({ createdAt: 1 });
  const authorMap = await hydrateAuthors(docs.map((d) => d.authorId.toString()));
  return docs.map((d) => toCommentDto(d, authorMap));
}

export async function createTaskComment(
  taskId: string,
  userId: string,
  input: CreateCommentInput,
): Promise<TaskCommentDto> {
  const task = await TaskModel.findById(taskId)
    .select('boardId title assigneeIds assigneeId createdBy')
    .lean();
  if (!task) throw AppError.notFound('Task not found');

  const boardId = task.boardId.toString();
  await requireBoardPermission(boardId, userId, BoardPermission.VIEW_BOARD);

  const comment = await TaskCommentModel.create({
    taskId,
    boardId,
    authorId: userId,
    body: input.body,
  });

  const authorMap = await hydrateAuthors([userId]);
  const dto = toCommentDto(comment, authorMap);
  emitToBoard(boardId, SocketEvent.COMMENT_CREATED, {
    boardId,
    taskId,
    actorId: userId,
    comment: dto,
  });

  // Notify task assignees & creator (excluding the comment author).
  const recipientIds = [
    ...(task.assigneeIds?.map((id) => id.toString()) ?? []),
    ...(task.assigneeId ? [task.assigneeId.toString()] : []),
    task.createdBy.toString(),
  ];
  await createNotifications({
    recipientIds,
    actorId: userId,
    type: NotificationType.TASK_COMMENT,
    title: `New comment on "${task.title}"`,
    message: input.body.slice(0, 120),
    boardId,
    taskId,
  });

  return dto;
}

export async function deleteTaskComment(
  commentId: string,
  userId: string,
): Promise<{ id: string; taskId: string; boardId: string }> {
  const comment = await TaskCommentModel.findById(commentId);
  if (!comment) throw AppError.notFound('Comment not found');

  const boardId = comment.boardId.toString();
  const access = await requireBoardPermission(
    boardId,
    userId,
    BoardPermission.VIEW_BOARD,
  );

  // Only the comment author or board owner can delete a comment.
  const isAuthor = comment.authorId.toString() === userId;
  const isOwner = access.role === BoardRole.OWNER;
  if (!isAuthor && !isOwner) {
    throw AppError.forbidden('You can only delete your own comments');
  }

  const taskId = comment.taskId.toString();
  await comment.deleteOne();
  emitToBoard(boardId, SocketEvent.COMMENT_DELETED, {
    boardId,
    taskId,
    commentId: comment._id.toString(),
  });
  return { id: comment._id.toString(), taskId, boardId };
}
