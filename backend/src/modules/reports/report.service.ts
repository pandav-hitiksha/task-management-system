import mongoose from 'mongoose';
import {
  BoardPermission,
  TASK_PRIORITY_VALUES,
  TASK_STATUS_VALUES,
  TaskPriority,
  TaskStatus,
} from '../../constants/enums.js';
import { BoardModel } from '../../models/board.model.js';
import { TaskModel } from '../../models/task.model.js';
import { UserModel } from '../../models/user.model.js';
import { AppError } from '../../utils/AppError.js';
import { listAccessibleBoardIds, requireBoardPermission } from '../boards/board.access.js';
import type { ReportQueryInput } from './report.schema.js';

const MAX_RANGE_DAYS = 366;
const DEFAULT_RANGE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface ReportSummary {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  inReviewTasks: number;
  todoTasks: number;
  overdueTasks: number;
  unassignedTasks: number;
  completionRate: number;
}

export interface DailyTrendPoint {
  date: string;
  created: number;
  completed: number;
}

export interface StatusBreakdownPoint {
  status: TaskStatus;
  count: number;
}

export interface PriorityBreakdownPoint {
  priority: TaskPriority;
  count: number;
}

export interface AssigneeWorkloadRow {
  userId: string | null;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  total: number;
  todo: number;
  inProgress: number;
  inReview: number;
  completed: number;
  overdue: number;
  completionRate: number;
}

export interface BoardBreakdownRow {
  boardId: string;
  name: string;
  color: string;
  total: number;
  completed: number;
  overdue: number;
  completionRate: number;
}

export interface AnalyticsReportDto {
  range: { from: string; to: string; days: number };
  scope: { boardId: string | null; boardName: string | null };
  summary: ReportSummary;
  dailyTrend: DailyTrendPoint[];
  byStatus: StatusBreakdownPoint[];
  byPriority: PriorityBreakdownPoint[];
  byAssignee: AssigneeWorkloadRow[];
  byBoard: BoardBreakdownRow[];
}

function parseDateRange(query: ReportQueryInput): {
  start: Date;
  end: Date;
  from: string;
  to: string;
  days: number;
} {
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

function buildDailySeries(
  start: Date,
  end: Date,
  rows: { _id: string; created: number; completed: number }[],
): DailyTrendPoint[] {
  const rowMap = new Map(rows.map((r) => [r._id, r]));
  const series: DailyTrendPoint[] = [];

  for (let ms = start.getTime(); ms <= end.getTime(); ms += DAY_MS) {
    const key = new Date(ms).toISOString().slice(0, 10);
    const hit = rowMap.get(key);
    series.push({
      date: key,
      created: hit?.created ?? 0,
      completed: hit?.completed ?? 0,
    });
  }
  return series;
}

export async function getAnalyticsReport(
  userId: string,
  query: ReportQueryInput,
): Promise<AnalyticsReportDto> {
  const range = parseDateRange(query);

  let boardIds: string[];
  let scopeBoardName: string | null = null;

  if (query.boardId) {
    const access = await requireBoardPermission(
      query.boardId,
      userId,
      BoardPermission.VIEW_REPORTS,
    );
    boardIds = [query.boardId];
    scopeBoardName = access.board.name;
  } else {
    boardIds = await listAccessibleBoardIds(userId);
  }

  const emptyReport: AnalyticsReportDto = {
    range: { from: range.from, to: range.to, days: range.days },
    scope: { boardId: query.boardId ?? null, boardName: scopeBoardName },
    summary: {
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      inReviewTasks: 0,
      todoTasks: 0,
      overdueTasks: 0,
      unassignedTasks: 0,
      completionRate: 0,
    },
    dailyTrend: buildDailySeries(range.start, range.end, []),
    byStatus: TASK_STATUS_VALUES.map((status) => ({ status, count: 0 })),
    byPriority: TASK_PRIORITY_VALUES.map((priority) => ({ priority, count: 0 })),
    byAssignee: [],
    byBoard: [],
  };

  if (boardIds.length === 0) return emptyReport;

  const boardObjIds = boardIds.map((id) => new mongoose.Types.ObjectId(id));
  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  // Bounded indexed $match protects MongoDB from full collection scans.
  const [facet] = await TaskModel.aggregate<{
    totals: Omit<ReportSummary, 'completionRate'>[];
    byStatus: { _id: TaskStatus; count: number }[];
    byPriority: { _id: TaskPriority; count: number }[];
    daily: { _id: string; created: number; completed: number }[];
    byAssignee: {
      _id: mongoose.Types.ObjectId | null;
      total: number;
      todo: number;
      inProgress: number;
      inReview: number;
      completed: number;
      overdue: number;
    }[];
    byBoard: {
      _id: mongoose.Types.ObjectId;
      total: number;
      completed: number;
      overdue: number;
    }[];
  }>([
    {
      $match: {
        boardId: { $in: boardObjIds },
        createdAt: { $gte: range.start, $lte: range.end },
      },
    },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalTasks: { $sum: 1 },
              completedTasks: { $sum: { $cond: [{ $eq: ['$status', TaskStatus.DONE] }, 1, 0] } },
              inProgressTasks: {
                $sum: { $cond: [{ $eq: ['$status', TaskStatus.IN_PROGRESS] }, 1, 0] },
              },
              inReviewTasks: {
                $sum: { $cond: [{ $eq: ['$status', TaskStatus.IN_REVIEW] }, 1, 0] },
              },
              todoTasks: { $sum: { $cond: [{ $eq: ['$status', TaskStatus.TODO] }, 1, 0] } },
              unassignedTasks: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: [{ $size: { $ifNull: ['$assigneeIds', []] } }, 0] },
                        { $eq: [{ $ifNull: ['$assigneeId', null] }, null] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              overdueTasks: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $ne: ['$dueDate', null] },
                        { $lt: ['$dueDate', startOfToday] },
                        { $ne: ['$status', TaskStatus.DONE] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ],
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        daily: [
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              created: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ['$status', TaskStatus.DONE] }, 1, 0] } },
            },
          },
        ],
        byAssignee: [
          {
            $addFields: {
              effectiveAssignees: {
                $cond: [
                  { $gt: [{ $size: { $ifNull: ['$assigneeIds', []] } }, 0] },
                  '$assigneeIds',
                  {
                    $cond: [
                      { $ne: [{ $ifNull: ['$assigneeId', null] }, null] },
                      ['$assigneeId'],
                      [null],
                    ],
                  },
                ],
              },
            },
          },
          { $unwind: '$effectiveAssignees' },
          {
            $group: {
              _id: '$effectiveAssignees',
              total: { $sum: 1 },
              todo: { $sum: { $cond: [{ $eq: ['$status', TaskStatus.TODO] }, 1, 0] } },
              inProgress: {
                $sum: { $cond: [{ $eq: ['$status', TaskStatus.IN_PROGRESS] }, 1, 0] },
              },
              inReview: {
                $sum: { $cond: [{ $eq: ['$status', TaskStatus.IN_REVIEW] }, 1, 0] },
              },
              completed: { $sum: { $cond: [{ $eq: ['$status', TaskStatus.DONE] }, 1, 0] } },
              overdue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $ne: ['$dueDate', null] },
                        { $lt: ['$dueDate', startOfToday] },
                        { $ne: ['$status', TaskStatus.DONE] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
          { $sort: { total: -1 } },
        ],
        byBoard: [
          {
            $group: {
              _id: '$boardId',
              total: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ['$status', TaskStatus.DONE] }, 1, 0] } },
              overdue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $ne: ['$dueDate', null] },
                        { $lt: ['$dueDate', startOfToday] },
                        { $ne: ['$status', TaskStatus.DONE] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
          { $sort: { total: -1 } },
        ],
      },
    },
  ]);

  const rawTotals = facet?.totals[0];
  const summary: ReportSummary = rawTotals
    ? {
        ...rawTotals,
        completionRate:
          rawTotals.totalTasks > 0
            ? Math.round((rawTotals.completedTasks / rawTotals.totalTasks) * 100)
            : 0,
      }
    : emptyReport.summary;

  const statusMap = new Map((facet?.byStatus ?? []).map((r) => [r._id, r.count]));
  const priorityMap = new Map((facet?.byPriority ?? []).map((r) => [r._id, r.count]));

  // Hydrate assignee user info in one batch query.
  const assigneeObjIds = (facet?.byAssignee ?? [])
    .map((r) => r._id)
    .filter((id): id is mongoose.Types.ObjectId => Boolean(id));
  const users =
    assigneeObjIds.length > 0
      ? await UserModel.find({ _id: { $in: assigneeObjIds } })
          .select('name email avatarUrl')
          .lean()
      : [];
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  const byAssignee: AssigneeWorkloadRow[] = (facet?.byAssignee ?? []).map((row) => {
    const idStr = row._id ? row._id.toString() : null;
    const user = idStr ? userMap.get(idStr) : undefined;
    return {
      userId: idStr,
      name: user?.name ?? 'Unassigned',
      email: user?.email ?? null,
      avatarUrl: user?.avatarUrl ?? null,
      total: row.total,
      todo: row.todo,
      inProgress: row.inProgress,
      inReview: row.inReview,
      completed: row.completed,
      overdue: row.overdue,
      completionRate: row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0,
    };
  });

  // Hydrate board metadata in one batch query.
  const boardDocs = await BoardModel.find({ _id: { $in: boardObjIds } })
    .select('name color')
    .lean();
  const boardDocMap = new Map(boardDocs.map((b) => [b._id.toString(), b]));

  const byBoard: BoardBreakdownRow[] = (facet?.byBoard ?? []).map((row) => {
    const doc = boardDocMap.get(row._id.toString());
    return {
      boardId: row._id.toString(),
      name: doc?.name ?? 'Board',
      color: doc?.color ?? '#0F766E',
      total: row.total,
      completed: row.completed,
      overdue: row.overdue,
      completionRate: row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0,
    };
  });

  return {
    range: { from: range.from, to: range.to, days: range.days },
    scope: { boardId: query.boardId ?? null, boardName: scopeBoardName },
    summary,
    dailyTrend: buildDailySeries(range.start, range.end, facet?.daily ?? []),
    byStatus: TASK_STATUS_VALUES.map((status) => ({
      status,
      count: statusMap.get(status) ?? 0,
    })),
    byPriority: TASK_PRIORITY_VALUES.map((priority) => ({
      priority,
      count: priorityMap.get(priority) ?? 0,
    })),
    byAssignee,
    byBoard,
  };
}
