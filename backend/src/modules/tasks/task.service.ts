import type { FilterQuery } from 'mongoose';
import {
  BoardPermission,
  DueDateFilter,
  NotificationType,
  TASK_STATUS_LABEL,
  TaskPriority,
  TaskStatus,
} from '../../constants/enums.js';
import { TaskModel, type ITask } from '../../models/task.model.js';
import { TaskCommentModel } from '../../models/taskComment.model.js';
import { TimeEntryModel } from '../../models/timeEntry.model.js';
import { UserModel } from '../../models/user.model.js';
import { SocketEvent } from '../../realtime/events.js';
import { emitToBoard } from '../../realtime/socket.js';
import { AppError } from '../../utils/AppError.js';
import {
  listAccessibleBoardIds,
  requireBoardPermission,
  resolveBoardAccess,
} from '../boards/board.access.js';
import { createNotifications } from '../notifications/notification.service.js';
import { getTaskTimeStatsMap } from '../timeEntries/timeEntry.service.js';
import {
  calculatePosition,
  getNextBoardPosition,
  rebalanceBoardTasks,
} from './task.ordering.js';
import type {
  BulkUpdateTasksInput,
  CreateTaskInput,
  MoveTaskInput,
  TaskQueryInput,
  UpdateTaskInput,
} from './task.schema.js';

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
  totalTimeSeconds: number;
  hasActiveTimer: boolean;
  createdBy: string;
  createdByUser: TaskAssigneeSummary | null;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

function extractTaskAssigneeIds(task: ITask): string[] {
  const raw =
    task.assigneeIds && task.assigneeIds.length > 0
      ? task.assigneeIds.map((id) => id.toString())
      : task.assigneeId
        ? [task.assigneeId.toString()]
        : [];
  return [...new Set(raw)];
}

function resolveIncomingAssigneeIds(input: {
  assigneeIds?: string[];
  assigneeId?: string | null;
}): string[] | undefined {
  if (input.assigneeIds !== undefined) {
    return [...new Set(input.assigneeIds)];
  }
  if (input.assigneeId !== undefined) {
    return input.assigneeId ? [input.assigneeId] : [];
  }
  return undefined;
}

async function resolveAssigneeMap(
  assigneeIds: (string | null | undefined)[],
): Promise<Map<string, TaskAssigneeSummary>> {
  const uniqueIds = [...new Set(assigneeIds.filter((id): id is string => Boolean(id)))];
  const map = new Map<string, TaskAssigneeSummary>();
  if (uniqueIds.length === 0) return map;

  const users = await UserModel.find({ _id: { $in: uniqueIds } })
    .select('name email avatarUrl')
    .lean();

  for (const user of users) {
    map.set(user._id.toString(), {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl ?? null,
    });
  }
  return map;
}

function toTaskDto(
  task: ITask,
  assigneeMap: Map<string, TaskAssigneeSummary>,
  timeStats?: { totalSeconds: number; hasActiveTimer: boolean },
): TaskDto {
  const assigneeIds = extractTaskAssigneeIds(task);
  const assignees = assigneeIds
    .map((id) => assigneeMap.get(id))
    .filter((u): u is TaskAssigneeSummary => Boolean(u));
  const primaryId = assigneeIds[0] ?? null;

  return {
    id: task._id.toString(),
    boardId: task.boardId.toString(),
    title: task.title,
    description: task.description ?? '',
    priority: task.priority,
    status: task.status,
    dueDate: task.dueDate ? task.dueDate.toISOString() : null,
    assigneeId: primaryId,
    assignee: primaryId ? (assigneeMap.get(primaryId) ?? null) : null,
    assigneeIds,
    assignees,
    position: task.position,
    totalTimeSeconds: timeStats?.totalSeconds ?? 0,
    hasActiveTimer: timeStats?.hasActiveTimer ?? false,
    createdBy: task.createdBy.toString(),
    createdByUser: assigneeMap.get(task.createdBy.toString()) ?? null,
    updatedBy: task.updatedBy.toString(),
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

async function ensureAssigneesExist(
  boardId: string,
  assigneeIds: string[] | undefined,
): Promise<void> {
  if (!assigneeIds || assigneeIds.length === 0) return;
  const checks = await Promise.all(
    assigneeIds.map((id) => resolveBoardAccess(boardId, id)),
  );
  if (checks.some((access) => !access)) {
    throw AppError.badRequest(
      'Every assignee must be the board owner or a shared member',
    );
  }
}

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getDayBounds() {
  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000 - 1);
  const endOfWeek = new Date(startOfToday.getTime() + 7 * 24 * 60 * 60 * 1000 - 1);
  return { startOfToday, endOfToday, endOfWeek };
}

function applyDueDateFilter(filter: FilterQuery<ITask>, dueDateFilter: DueDateFilter): void {
  const { startOfToday, endOfToday, endOfWeek } = getDayBounds();

  switch (dueDateFilter) {
    case DueDateFilter.OVERDUE:
      filter.dueDate = { $lt: startOfToday, $ne: null };
      filter.status = filter.status ?? { $ne: TaskStatus.DONE };
      break;
    case DueDateFilter.TODAY:
      filter.dueDate = { $gte: startOfToday, $lte: endOfToday };
      break;
    case DueDateFilter.THIS_WEEK:
      filter.dueDate = { $gte: startOfToday, $lte: endOfWeek };
      break;
    case DueDateFilter.UPCOMING:
      filter.dueDate = { $gt: endOfWeek };
      break;
    case DueDateFilter.NO_DATE:
      filter.dueDate = null;
      break;
    default:
      break;
  }
}

export async function listTasks(userId: string, query: TaskQueryInput): Promise<TaskDto[]> {
  let boardIds: string[];

  if (query.boardId) {
    await requireBoardPermission(query.boardId, userId, BoardPermission.VIEW_BOARD);
    boardIds = [query.boardId];
  } else {
    boardIds = await listAccessibleBoardIds(userId);
    if (boardIds.length === 0) return [];
  }

  const filter: FilterQuery<ITask> = { boardId: { $in: boardIds } };

  if (query.search) {
    filter.title = { $regex: escapeRegex(query.search), $options: 'i' };
  }
  if (query.priority) filter.priority = query.priority;
  if (query.status) filter.status = query.status;
  if (query.assigneeId === 'unassigned') {
    filter.$or = [
      { assigneeIds: { $size: 0 } },
      { assigneeIds: { $exists: false }, assigneeId: null },
    ];
  } else if (query.assigneeId) {
    filter.$or = [
      { assigneeIds: query.assigneeId },
      { assigneeId: query.assigneeId },
    ];
  }
  if (query.dueDate !== undefined && query.dueDate !== DueDateFilter.ALL) {
    applyDueDateFilter(filter, query.dueDate);
  }

  const tasks = await TaskModel.find(filter).sort({ position: 1, createdAt: 1 });
  const userIds = tasks.flatMap((t) => [...extractTaskAssigneeIds(t), t.createdBy.toString()]);
  const [assigneeMap, timeMap] = await Promise.all([
    resolveAssigneeMap(userIds),
    getTaskTimeStatsMap(tasks.map((t) => t._id.toString())),
  ]);
  return tasks.map((task) => toTaskDto(task, assigneeMap, timeMap.get(task._id.toString())));
}

export async function getTaskById(taskId: string, userId: string): Promise<TaskDto> {
  const task = await TaskModel.findById(taskId);
  if (!task) throw AppError.notFound('Task not found');

  await requireBoardPermission(task.boardId.toString(), userId, BoardPermission.VIEW_BOARD);
  const [assigneeMap, timeMap] = await Promise.all([
    resolveAssigneeMap([...extractTaskAssigneeIds(task), task.createdBy.toString()]),
    getTaskTimeStatsMap([task._id.toString()]),
  ]);
  return toTaskDto(task, assigneeMap, timeMap.get(task._id.toString()));
}

export async function createTask(
  boardId: string,
  userId: string,
  input: CreateTaskInput,
): Promise<TaskDto> {
  await requireBoardPermission(boardId, userId, BoardPermission.CREATE_TASK);
  const incomingAssignees = resolveIncomingAssigneeIds(input) ?? [];
  if (incomingAssignees.length > 0) {
    await ensureAssigneesExist(boardId, incomingAssignees);
  }

  const position = await getNextBoardPosition(boardId);

  const task = await TaskModel.create({
    boardId,
    title: input.title,
    description: input.description,
    priority: input.priority,
    status: input.status,
    dueDate: input.dueDate ?? null,
    assigneeIds: incomingAssignees,
    assigneeId: incomingAssignees[0] ?? null,
    position,
    createdBy: userId,
    updatedBy: userId,
  });

  const assigneeMap = await resolveAssigneeMap([
    ...extractTaskAssigneeIds(task),
    task.createdBy.toString(),
  ]);
  const dto = toTaskDto(task, assigneeMap);
  emitToBoard(boardId, SocketEvent.TASK_CREATED, { boardId, actorId: userId, task: dto });
  if (incomingAssignees.length > 0) {
    await createNotifications({
      recipientIds: incomingAssignees,
      actorId: userId,
      type: NotificationType.TASK_ASSIGNED,
      title: `Assigned to "${task.title}"`,
      message: `Priority: ${task.priority} • Status: ${TASK_STATUS_LABEL[task.status]}`,
      boardId,
      taskId: dto.id,
    });
  }
  return dto;
}

export async function updateTask(
  taskId: string,
  userId: string,
  input: UpdateTaskInput,
): Promise<TaskDto> {
  const task = await TaskModel.findById(taskId);
  if (!task) throw AppError.notFound('Task not found');

  const boardId = task.boardId.toString();
  const prevAssigneeIds = extractTaskAssigneeIds(task);
  const prevStatus = task.status;
  const touchesDetails =
    input.title !== undefined ||
    input.description !== undefined ||
    input.priority !== undefined ||
    input.dueDate !== undefined;
  const touchesStatus = input.status !== undefined;
  const incomingAssignees = resolveIncomingAssigneeIds(input);
  const touchesAssignees = incomingAssignees !== undefined;

  if (touchesDetails) {
    await requireBoardPermission(boardId, userId, BoardPermission.EDIT_TASK);
  }
  if (touchesStatus) {
    await requireBoardPermission(boardId, userId, BoardPermission.CHANGE_STATUS);
  }
  if (touchesAssignees) {
    await requireBoardPermission(boardId, userId, BoardPermission.ASSIGN_TASKS);
    await ensureAssigneesExist(boardId, incomingAssignees);
    task.assigneeIds = incomingAssignees as unknown as ITask['assigneeIds'];
    task.assigneeId = (incomingAssignees[0] ?? null) as unknown as ITask['assigneeId'];
  }

  if (input.title !== undefined) task.title = input.title;
  if (input.description !== undefined) task.description = input.description;
  if (input.priority !== undefined) task.priority = input.priority;
  if (input.status !== undefined) task.status = input.status;
  if (input.dueDate !== undefined) task.dueDate = input.dueDate;
  task.updatedBy = userId as unknown as ITask['updatedBy'];

  await task.save();
  const assigneeMap = await resolveAssigneeMap([
    ...extractTaskAssigneeIds(task),
    task.createdBy.toString(),
  ]);
  const dto = toTaskDto(task, assigneeMap);
  emitToBoard(boardId, SocketEvent.TASK_UPDATED, { boardId, actorId: userId, task: dto });

  // Notify newly added assignees.
  if (touchesAssignees) {
    const addedAssignees = incomingAssignees.filter((id) => !prevAssigneeIds.includes(id));
    if (addedAssignees.length > 0) {
      await createNotifications({
        recipientIds: addedAssignees,
        actorId: userId,
        type: NotificationType.TASK_ASSIGNED,
        title: `Assigned to "${task.title}"`,
        message: `Status: ${TASK_STATUS_LABEL[task.status]}`,
        boardId,
        taskId: dto.id,
      });
    }
  }

  // Auto-stop any running timers when a task is marked DONE.
  if (touchesStatus && input.status === TaskStatus.DONE && prevStatus !== TaskStatus.DONE) {
    const now = new Date();
    const running = await TimeEntryModel.find({ taskId: task._id, endedAt: null });
    for (const entry of running) {
      entry.endedAt = now;
      entry.durationSeconds = Math.max(
        1,
        Math.round((now.getTime() - entry.startedAt.getTime()) / 1000),
      );
      await entry.save();
    }
    if (running.length > 0) {
      emitToBoard(boardId, SocketEvent.TIME_ENTRY_UPDATED, { boardId, taskId: dto.id });
    }
  }

  // Notify existing assignees on status changes.
  if (touchesStatus && input.status !== undefined && input.status !== prevStatus) {
    const targets = extractTaskAssigneeIds(task);
    if (targets.length > 0) {
      await createNotifications({
        recipientIds: targets,
        actorId: userId,
        type: NotificationType.TASK_STATUS_CHANGED,
        title: `Status updated on "${task.title}"`,
        message: `${TASK_STATUS_LABEL[prevStatus]} → ${TASK_STATUS_LABEL[input.status]}`,
        boardId,
        taskId: dto.id,
      });
    }
  }

  return dto;
}

export async function deleteTask(
  taskId: string,
  userId: string,
): Promise<{ id: string; boardId: string }> {
  const task = await TaskModel.findById(taskId);
  if (!task) throw AppError.notFound('Task not found');

  await requireBoardPermission(task.boardId.toString(), userId, BoardPermission.DELETE_TASK);
  const boardId = task.boardId.toString();
  await TaskCommentModel.deleteMany({ taskId: task._id });
  await TimeEntryModel.deleteMany({ taskId: task._id });
  await task.deleteOne();
  emitToBoard(boardId, SocketEvent.TASK_DELETED, {
    boardId,
    actorId: userId,
    taskId: task._id.toString(),
  });
  return { id: task._id.toString(), boardId };
}

export async function bulkUpdateTasks(
  userId: string,
  input: BulkUpdateTasksInput,
): Promise<{ updatedCount: number; taskIds: string[] }> {
  const uniqueIds = [...new Set(input.taskIds)];
  const tasks = await TaskModel.find({ _id: { $in: uniqueIds } })
    .select('_id boardId')
    .lean();

  if (tasks.length !== uniqueIds.length) {
    throw AppError.notFound('One or more selected tasks could not be found');
  }

  // Verify BULK_UPDATE_TASKS permission on every affected board before mutating.
  const distinctBoardIds = [...new Set(tasks.map((t) => t.boardId.toString()))];
  await Promise.all(
    distinctBoardIds.map((boardId) =>
      requireBoardPermission(boardId, userId, BoardPermission.BULK_UPDATE_TASKS),
    ),
  );

  const patch: Record<string, unknown> = { updatedBy: userId };
  if (input.status !== undefined) patch.status = input.status;
  if (input.priority !== undefined) patch.priority = input.priority;

  const result = await TaskModel.updateMany(
    { _id: { $in: uniqueIds } },
    { $set: patch },
  );

  for (const boardId of distinctBoardIds) {
    emitToBoard(boardId, SocketEvent.TASKS_BULK_UPDATED, {
      boardId,
      actorId: userId,
      taskIds: uniqueIds,
    });
  }
  return { updatedCount: result.modifiedCount, taskIds: uniqueIds };
}

export async function moveTask(
  taskId: string,
  userId: string,
  input: MoveTaskInput,
): Promise<TaskDto> {
  const task = await TaskModel.findById(taskId);
  if (!task) throw AppError.notFound('Task not found');

  const sourceBoardId = task.boardId.toString();
  const targetBoardId = input.targetBoardId;

  // Enforce MOVE_TASK permission on BOTH source and target boards.
  await requireBoardPermission(sourceBoardId, userId, BoardPermission.MOVE_TASK);
  if (targetBoardId !== sourceBoardId) {
    await requireBoardPermission(targetBoardId, userId, BoardPermission.MOVE_TASK);
  }

  let prevPos: number | null = null;
  let nextPos: number | null = null;

  if (input.afterTaskId) {
    const afterTask = await TaskModel.findOne({
      _id: input.afterTaskId,
      boardId: targetBoardId,
    })
      .select('position')
      .lean();
    if (afterTask) prevPos = afterTask.position;
  }

  if (input.beforeTaskId) {
    const beforeTask = await TaskModel.findOne({
      _id: input.beforeTaskId,
      boardId: targetBoardId,
    })
      .select('position')
      .lean();
    if (beforeTask) nextPos = beforeTask.position;
  }

  let position: number;
  let needsRebalance = false;

  if (prevPos === null && nextPos === null && !input.afterTaskId && !input.beforeTaskId) {
    position = await getNextBoardPosition(targetBoardId);
  } else {
    const calc = calculatePosition(prevPos, nextPos);
    position = calc.position;
    needsRebalance = calc.needsRebalance;
  }

  task.boardId = targetBoardId as unknown as ITask['boardId'];
  task.position = position;
  if (input.status !== undefined) task.status = input.status;
  task.updatedBy = userId as unknown as ITask['updatedBy'];
  await task.save();

  const finalTask = needsRebalance
    ? (await rebalanceBoardTasks(targetBoardId), await TaskModel.findById(task._id)) ?? task
    : task;

  const assigneeMap = await resolveAssigneeMap([
    ...extractTaskAssigneeIds(finalTask),
    finalTask.createdBy.toString(),
  ]);
  const dto = toTaskDto(finalTask, assigneeMap);
  emitToBoard(sourceBoardId, SocketEvent.TASK_MOVED, {
    sourceBoardId,
    targetBoardId,
    actorId: userId,
    task: dto,
  });
  if (targetBoardId !== sourceBoardId) {
    emitToBoard(targetBoardId, SocketEvent.TASK_MOVED, {
      sourceBoardId,
      targetBoardId,
      actorId: userId,
      task: dto,
    });
  }
  return dto;
}
