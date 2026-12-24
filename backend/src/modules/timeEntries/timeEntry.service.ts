import mongoose from 'mongoose';
import { BoardPermission, BoardRole, TaskStatus } from '../../constants/enums.js';
import { BoardModel } from '../../models/board.model.js';
import { TaskModel } from '../../models/task.model.js';
import { TimeEntryModel, type ITimeEntry } from '../../models/timeEntry.model.js';
import { UserModel } from '../../models/user.model.js';
import { SocketEvent } from '../../realtime/events.js';
import { emitToBoard } from '../../realtime/socket.js';
import { AppError } from '../../utils/AppError.js';
import { listAccessibleBoardIds, requireBoardPermission } from '../boards/board.access.js';
import type {
  StartTimerInput,
  TimeLogsQueryInput,
  TimeReportQueryInput,
} from './timeEntry.schema.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 366;
const DEFAULT_RANGE_DAYS = 30;

export interface TimeEntryUserSummary {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface TimeEntryDto {
  id: string;
  taskId: string;
  boardId: string;
  userId: string;
  user: TimeEntryUserSummary | null;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
  note: string;
  isRunning: boolean;
}

export interface TaskTimeSummaryDto {
  entries: TimeEntryDto[];
  totalSeconds: number;
  activeEntry: TimeEntryDto | null;
}

export interface TimeReportDto {
  range: { from: string; to: string; days: number };
  summary: {
    totalSeconds: number;
    totalEntries: number;
    activeTimers: number;
    avgSecondsPerTask: number;
  };
  byDay: { date: string; seconds: number; hours: number }[];
  byUser: {
    userId: string;
    name: string;
    avatarUrl: string | null;
    seconds: number;
    entries: number;
  }[];
  byTask: {
    taskId: string;
    title: string;
    boardId: string;
    boardName: string;
    seconds: number;
    entries: number;
  }[];
}

async function hydrateUsers(userIds: string[]): Promise<Map<string, TimeEntryUserSummary>> {
  const uniqueIds = [...new Set(userIds)];
  const map = new Map<string, TimeEntryUserSummary>();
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

function toDto(doc: ITimeEntry, userMap: Map<string, TimeEntryUserSummary>): TimeEntryDto {
  const userId = doc.userId.toString();
  const isRunning = doc.endedAt === null;
  const durationSeconds = isRunning
    ? Math.max(0, Math.floor((Date.now() - doc.startedAt.getTime()) / 1000))
    : doc.durationSeconds;

  return {
    id: doc._id.toString(),
    taskId: doc.taskId.toString(),
    boardId: doc.boardId.toString(),
    userId,
    user: userMap.get(userId) ?? null,
    startedAt: doc.startedAt.toISOString(),
    endedAt: doc.endedAt ? doc.endedAt.toISOString() : null,
    durationSeconds,
    note: doc.note ?? '',
    isRunning,
  };
}

export async function getTaskTimeStatsMap(
  taskIds: string[],
): Promise<Map<string, { totalSeconds: number; hasActiveTimer: boolean }>> {
  const map = new Map<string, { totalSeconds: number; hasActiveTimer: boolean }>();
  if (taskIds.length === 0) return map;

  const objIds = taskIds.map((id) => new mongoose.Types.ObjectId(id));
  const rows = await TimeEntryModel.aggregate<{
    _id: mongoose.Types.ObjectId;
    completedSeconds: number;
    activeCount: number;
  }>([
    { $match: { taskId: { $in: objIds } } },
    {
      $group: {
        _id: '$taskId',
        completedSeconds: {
          $sum: { $cond: [{ $ne: ['$endedAt', null] }, '$durationSeconds', 0] },
        },
        activeCount: {
          $sum: { $cond: [{ $eq: ['$endedAt', null] }, 1, 0] },
        },
      },
    },
  ]);

  for (const row of rows) {
    map.set(row._id.toString(), {
      totalSeconds: row.completedSeconds,
      hasActiveTimer: row.activeCount > 0,
    });
  }
  return map;
}

export async function listTaskTimeEntries(
  taskId: string,
  userId: string,
): Promise<TaskTimeSummaryDto> {
  const task = await TaskModel.findById(taskId).select('boardId').lean();
  if (!task) throw AppError.notFound('Task not found');

  await requireBoardPermission(task.boardId.toString(), userId, BoardPermission.VIEW_BOARD);

  const docs = await TimeEntryModel.find({ taskId }).sort({ startedAt: -1 }).limit(50);
  const userMap = await hydrateUsers(docs.map((d) => d.userId.toString()));
  const entries = docs.map((d) => toDto(d, userMap));
  const activeEntry = entries.find((e) => e.isRunning && e.userId === userId) ?? null;
  const totalSeconds = entries.reduce((sum, e) => sum + e.durationSeconds, 0);

  return { entries, totalSeconds, activeEntry };
}

export interface ActiveTimerDto {
  id: string;
  taskId: string;
  taskTitle: string;
  boardId: string;
  boardName: string;
  boardColor: string;
  startedAt: string;
  note: string;
}

export async function listActiveUserTimers(userId: string): Promise<ActiveTimerDto[]> {
  const entries = await TimeEntryModel.find({ userId, endedAt: null })
    .sort({ startedAt: -1 })
    .lean();
  if (entries.length === 0) return [];

  const taskIds = [...new Set(entries.map((e) => e.taskId.toString()))];
  const boardIds = [...new Set(entries.map((e) => e.boardId.toString()))];

  const [tasks, boards] = await Promise.all([
    TaskModel.find({ _id: { $in: taskIds } }).select('title').lean(),
    BoardModel.find({ _id: { $in: boardIds } }).select('name color').lean(),
  ]);

  const taskMap = new Map(tasks.map((t) => [t._id.toString(), t.title]));
  const boardMap = new Map(
    boards.map((b) => [b._id.toString(), { name: b.name, color: b.color }]),
  );

  // Clean up any orphaned running timers whose task or board was deleted earlier.
  const orphanIds: mongoose.Types.ObjectId[] = [];
  const validTimers: ActiveTimerDto[] = [];

  for (const e of entries) {
    const tId = e.taskId.toString();
    const bId = e.boardId.toString();
    const taskTitle = taskMap.get(tId);
    const boardInfo = boardMap.get(bId);
    if (!taskTitle || !boardInfo) {
      orphanIds.push(e._id);
      continue;
    }
    validTimers.push({
      id: e._id.toString(),
      taskId: tId,
      taskTitle,
      boardId: bId,
      boardName: boardInfo.name,
      boardColor: boardInfo.color,
      startedAt: e.startedAt.toISOString(),
      note: e.note ?? '',
    });
  }

  if (orphanIds.length > 0) {
    await TimeEntryModel.deleteMany({ _id: { $in: orphanIds } });
  }

  return validTimers;
}

export async function startTaskTimer(
  taskId: string,
  userId: string,
  input: StartTimerInput,
): Promise<TimeEntryDto> {
  const task = await TaskModel.findById(taskId).select('boardId status').lean();
  if (!task) throw AppError.notFound('Task not found');

  const boardId = task.boardId.toString();
  await requireBoardPermission(boardId, userId, BoardPermission.VIEW_BOARD);

  if (task.status === TaskStatus.DONE) {
    throw AppError.badRequest('Cannot start a timer on a completed task');
  }

  // Allow multiple simultaneous task timers per user; only prevent duplicate on the same task.
  const existing = await TimeEntryModel.findOne({ taskId, userId, endedAt: null });
  if (existing) {
    const userMap = await hydrateUsers([userId]);
    return toDto(existing, userMap);
  }

  const created = await TimeEntryModel.create({
    taskId,
    boardId,
    userId,
    startedAt: new Date(),
    endedAt: null,
    durationSeconds: 0,
    note: input.note ?? '',
  });

  const userMap = await hydrateUsers([userId]);
  const dto = toDto(created, userMap);
  emitToBoard(boardId, SocketEvent.TIME_ENTRY_UPDATED, { boardId, taskId });
  return dto;
}

export async function stopTaskTimer(
  taskId: string,
  userId: string,
): Promise<TimeEntryDto> {
  const task = await TaskModel.findById(taskId).select('boardId').lean();
  if (!task) throw AppError.notFound('Task not found');

  const boardId = task.boardId.toString();
  await requireBoardPermission(boardId, userId, BoardPermission.VIEW_BOARD);

  const active = await TimeEntryModel.findOne({ taskId, userId, endedAt: null });
  if (!active) {
    throw AppError.badRequest('No active timer running for this task');
  }

  const now = new Date();
  active.endedAt = now;
  active.durationSeconds = Math.max(
    1,
    Math.round((now.getTime() - active.startedAt.getTime()) / 1000),
  );
  await active.save();

  const userMap = await hydrateUsers([userId]);
  const dto = toDto(active, userMap);
  emitToBoard(boardId, SocketEvent.TIME_ENTRY_UPDATED, { boardId, taskId });
  return dto;
}

export async function deleteTimeEntry(
  entryId: string,
  userId: string,
): Promise<{ id: string; taskId: string; boardId: string }> {
  const entry = await TimeEntryModel.findById(entryId);
  if (!entry) throw AppError.notFound('Time entry not found');

  const boardId = entry.boardId.toString();
  const access = await requireBoardPermission(boardId, userId, BoardPermission.VIEW_BOARD);

  const isAuthor = entry.userId.toString() === userId;
  const isOwner = access.role === BoardRole.OWNER;
  if (!isAuthor && !isOwner) {
    throw AppError.forbidden('You can only delete your own time entries');
  }

  const taskId = entry.taskId.toString();
  await entry.deleteOne();
  emitToBoard(boardId, SocketEvent.TIME_ENTRY_UPDATED, { boardId, taskId });
  return { id: entry._id.toString(), taskId, boardId };
}

function parseDateRange(query: TimeReportQueryInput) {
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const end = query.to
    ? new Date(`${query.to}T23:59:59.999Z`)
    : new Date(todayUtc.getTime() + DAY_MS - 1);
  const start = query.from
    ? new Date(`${query.from}T00:00:00.000Z`)
    : new Date(todayUtc.getTime() - (DEFAULT_RANGE_DAYS - 1) * DAY_MS);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw AppError.badRequest('Invalid report date range');
  }
  if (start.getTime() > end.getTime()) {
    throw AppError.badRequest('"from" date must be on or before "to" date');
  }
  const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / DAY_MS));
  if (days > MAX_RANGE_DAYS) {
    throw AppError.badRequest(`Date range cannot exceed ${MAX_RANGE_DAYS} days`);
  }
  return {
    start,
    end,
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
    days,
  };
}

export interface TimesheetRowDto {
  id: string;
  taskId: string;
  taskTitle: string;
  boardId: string;
  boardName: string;
  boardColor: string;
  userId: string;
  user: TimeEntryUserSummary | null;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
  note: string;
  isRunning: boolean;
}

export async function listTimesheetEntries(
  userId: string,
  query: TimeLogsQueryInput,
): Promise<{ entries: TimesheetRowDto[]; totalSeconds: number }> {
  const range = parseDateRange(query);

  let boardIds: string[];
  if (query.boardId) {
    await requireBoardPermission(query.boardId, userId, BoardPermission.VIEW_BOARD);
    boardIds = [query.boardId];
  } else {
    boardIds = await listAccessibleBoardIds(userId);
  }

  if (boardIds.length === 0) return { entries: [], totalSeconds: 0 };

  const filter: Record<string, unknown> = {
    boardId: { $in: boardIds.map((id) => new mongoose.Types.ObjectId(id)) },
    startedAt: { $gte: range.start, $lte: range.end },
  };
  if (query.userId) {
    filter.userId = new mongoose.Types.ObjectId(query.userId);
  }

  const docs = await TimeEntryModel.find(filter)
    .sort({ startedAt: -1 })
    .limit(query.limit ?? 100);

  if (docs.length === 0) return { entries: [], totalSeconds: 0 };

  const taskIds = [...new Set(docs.map((d) => d.taskId.toString()))];
  const uniqueBoardIds = [...new Set(docs.map((d) => d.boardId.toString()))];

  const [userMap, tasks, boards] = await Promise.all([
    hydrateUsers(docs.map((d) => d.userId.toString())),
    TaskModel.find({ _id: { $in: taskIds } }).select('title').lean(),
    BoardModel.find({ _id: { $in: uniqueBoardIds } }).select('name color').lean(),
  ]);

  const taskMap = new Map(tasks.map((t) => [t._id.toString(), t.title]));
  const boardMap = new Map(
    boards.map((b) => [b._id.toString(), { name: b.name, color: b.color }]),
  );

  const entries: TimesheetRowDto[] = docs.map((doc) => {
    const base = toDto(doc, userMap);
    const boardInfo = boardMap.get(base.boardId);
    return {
      id: base.id,
      taskId: base.taskId,
      taskTitle: taskMap.get(base.taskId) ?? 'Deleted task',
      boardId: base.boardId,
      boardName: boardInfo?.name ?? 'Board',
      boardColor: boardInfo?.color ?? '#0F766E',
      userId: base.userId,
      user: base.user,
      startedAt: base.startedAt,
      endedAt: base.endedAt,
      durationSeconds: base.durationSeconds,
      note: base.note,
      isRunning: base.isRunning,
    };
  });

  const totalSeconds = entries.reduce((sum, e) => sum + e.durationSeconds, 0);
  return { entries, totalSeconds };
}

export async function getTimeReport(
  userId: string,
  query: TimeReportQueryInput,
): Promise<TimeReportDto> {
  const range = parseDateRange(query);

  let boardIds: string[];
  if (query.boardId) {
    await requireBoardPermission(query.boardId, userId, BoardPermission.VIEW_REPORTS);
    boardIds = [query.boardId];
  } else {
    boardIds = await listAccessibleBoardIds(userId);
  }

  const byDayEmpty: { date: string; seconds: number; hours: number }[] = [];
  for (let ms = range.start.getTime(); ms <= range.end.getTime(); ms += DAY_MS) {
    byDayEmpty.push({ date: new Date(ms).toISOString().slice(0, 10), seconds: 0, hours: 0 });
  }

  if (boardIds.length === 0) {
    return {
      range: { from: range.from, to: range.to, days: range.days },
      summary: { totalSeconds: 0, totalEntries: 0, activeTimers: 0, avgSecondsPerTask: 0 },
      byDay: byDayEmpty,
      byUser: [],
      byTask: [],
    };
  }

  const boardObjIds = boardIds.map((id) => new mongoose.Types.ObjectId(id));
  const [facet] = await TimeEntryModel.aggregate<{
    totals: { totalSeconds: number; totalEntries: number; activeTimers: number }[];
    byDay: { _id: string; seconds: number }[];
    byUser: { _id: mongoose.Types.ObjectId; seconds: number; entries: number }[];
    byTask: { _id: mongoose.Types.ObjectId; seconds: number; entries: number }[];
  }>([
    {
      $match: {
        boardId: { $in: boardObjIds },
        startedAt: { $gte: range.start, $lte: range.end },
      },
    },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalSeconds: { $sum: '$durationSeconds' },
              totalEntries: { $sum: 1 },
              activeTimers: {
                $sum: { $cond: [{ $eq: ['$endedAt', null] }, 1, 0] },
              },
            },
          },
        ],
        byDay: [
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$startedAt' } },
              seconds: { $sum: '$durationSeconds' },
            },
          },
        ],
        byUser: [
          {
            $group: {
              _id: '$userId',
              seconds: { $sum: '$durationSeconds' },
              entries: { $sum: 1 },
            },
          },
          { $sort: { seconds: -1 } },
        ],
        byTask: [
          {
            $group: {
              _id: '$taskId',
              seconds: { $sum: '$durationSeconds' },
              entries: { $sum: 1 },
            },
          },
          { $sort: { seconds: -1 } },
          { $limit: 10 },
        ],
      },
    },
  ]);

  const rawTotals = facet?.totals[0] ?? { totalSeconds: 0, totalEntries: 0, activeTimers: 0 };
  const taskCount = facet?.byTask.length ?? 0;

  const dayMap = new Map((facet?.byDay ?? []).map((r) => [r._id, r.seconds]));
  const byDay = byDayEmpty.map((slot) => {
    const seconds = dayMap.get(slot.date) ?? 0;
    return {
      date: slot.date,
      seconds,
      hours: Number((seconds / 3600).toFixed(2)),
    };
  });

  const userMap = await hydrateUsers((facet?.byUser ?? []).map((u) => u._id.toString()));
  const byUser = (facet?.byUser ?? []).map((row) => {
    const idStr = row._id.toString();
    const u = userMap.get(idStr);
    return {
      userId: idStr,
      name: u?.name ?? 'Member',
      avatarUrl: u?.avatarUrl ?? null,
      seconds: row.seconds,
      entries: row.entries,
    };
  });

  const taskIds = (facet?.byTask ?? []).map((t) => t._id);
  const taskDocs =
    taskIds.length > 0
      ? await TaskModel.find({ _id: { $in: taskIds } }).select('title boardId').lean()
      : [];
  const taskDocMap = new Map(taskDocs.map((t) => [t._id.toString(), t]));

  const boardDocs = await BoardModel.find({ _id: { $in: boardObjIds } }).select('name').lean();
  const boardNameMap = new Map(boardDocs.map((b) => [b._id.toString(), b.name]));

  const byTask = (facet?.byTask ?? []).map((row) => {
    const doc = taskDocMap.get(row._id.toString());
    const bId = doc?.boardId.toString() ?? '';
    return {
      taskId: row._id.toString(),
      title: doc?.title ?? 'Deleted task',
      boardId: bId,
      boardName: boardNameMap.get(bId) ?? 'Board',
      seconds: row.seconds,
      entries: row.entries,
    };
  });

  return {
    range: { from: range.from, to: range.to, days: range.days },
    summary: {
      ...rawTotals,
      avgSecondsPerTask: taskCount > 0 ? Math.round(rawTotals.totalSeconds / taskCount) : 0,
    },
    byDay,
    byUser,
    byTask,
  };
}
