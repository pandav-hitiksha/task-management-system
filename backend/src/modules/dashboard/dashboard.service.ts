import mongoose from 'mongoose';
import { TaskPriority, TaskStatus } from '../../constants/enums.js';
import { TaskModel } from '../../models/task.model.js';
import { listAccessibleBoardIds } from '../boards/board.access.js';

export interface DashboardSummaryDto {
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  dueTodayTasks: number;
  inProgressTasks: number;
  completionRate: number;
  byPriority: Record<TaskPriority, number>;
  byStatus: Record<TaskStatus, number>;
}

export async function getDashboardSummary(userId: string): Promise<DashboardSummaryDto> {
  const boardIds = await listAccessibleBoardIds(userId);

  const emptySummary: DashboardSummaryDto = {
    totalTasks: 0,
    completedTasks: 0,
    overdueTasks: 0,
    dueTodayTasks: 0,
    inProgressTasks: 0,
    completionRate: 0,
    byPriority: {
      [TaskPriority.LOW]: 0,
      [TaskPriority.MEDIUM]: 0,
      [TaskPriority.HIGH]: 0,
      [TaskPriority.URGENT]: 0,
    },
    byStatus: {
      [TaskStatus.TODO]: 0,
      [TaskStatus.IN_PROGRESS]: 0,
      [TaskStatus.IN_REVIEW]: 0,
      [TaskStatus.DONE]: 0,
    },
  };

  if (boardIds.length === 0) return emptySummary;

  const boardObjIds = boardIds.map((id) => new mongoose.Types.ObjectId(id));
  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000 - 1);

  const [facetResult] = await TaskModel.aggregate<{
    totals: {
      totalTasks: number;
      completedTasks: number;
      overdueTasks: number;
      dueTodayTasks: number;
      inProgressTasks: number;
    }[];
    byPriority: { _id: TaskPriority; count: number }[];
    byStatus: { _id: TaskStatus; count: number }[];
  }>([
    { $match: { boardId: { $in: boardObjIds } } },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalTasks: { $sum: 1 },
              completedTasks: {
                $sum: { $cond: [{ $eq: ['$status', TaskStatus.DONE] }, 1, 0] },
              },
              inProgressTasks: {
                $sum: { $cond: [{ $eq: ['$status', TaskStatus.IN_PROGRESS] }, 1, 0] },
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
              dueTodayTasks: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $gte: ['$dueDate', startOfToday] },
                        { $lte: ['$dueDate', endOfToday] },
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
        byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
      },
    },
  ]);

  const totals = facetResult?.totals[0];
  if (!totals) return emptySummary;

  const byPriority = { ...emptySummary.byPriority };
  for (const row of facetResult.byPriority) {
    byPriority[row._id] = row.count;
  }

  const byStatus = { ...emptySummary.byStatus };
  for (const row of facetResult.byStatus) {
    byStatus[row._id] = row.count;
  }

  const completionRate =
    totals.totalTasks > 0
      ? Math.round((totals.completedTasks / totals.totalTasks) * 100)
      : 0;

  return {
    totalTasks: totals.totalTasks,
    completedTasks: totals.completedTasks,
    overdueTasks: totals.overdueTasks,
    dueTodayTasks: totals.dueTodayTasks,
    inProgressTasks: totals.inProgressTasks,
    completionRate,
    byPriority,
    byStatus,
  };
}
