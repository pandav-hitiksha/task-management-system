import mongoose from 'mongoose';
import { BoardPermission, TaskStatus, TeamRole } from '../../constants/enums.js';
import { BoardModel } from '../../models/board.model.js';
import { BoardMemberModel } from '../../models/boardMember.model.js';
import { TaskModel } from '../../models/task.model.js';
import { TaskCommentModel } from '../../models/taskComment.model.js';
import { TimeEntryModel } from '../../models/timeEntry.model.js';
import { UserModel } from '../../models/user.model.js';
import { listAccessibleBoardIds, requireBoardPermission } from '../boards/board.access.js';
import type { ActivityQueryInput } from './workspace.schema.js';

export interface WorkspaceTeamMemberDto {
  userId: string;
  name: string;
  email: string;
  teamRole: TeamRole;
  avatarUrl: string | null;
  boards: { id: string; name: string; color: string }[];
  activeTasks: number;
  completedTasks: number;
  overdueTasks: number;
  totalTimeSeconds: number;
}

export interface ActivityFeedItemDto {
  id: string;
  kind: 'task' | 'comment' | 'timer' | 'member';
  title: string;
  description: string;
  boardId: string;
  boardName: string;
  boardColor: string;
  actor: { id: string; name: string; avatarUrl: string | null } | null;
  timestamp: string;
}

export async function getWorkspaceTeam(userId: string): Promise<WorkspaceTeamMemberDto[]> {
  const boardIds = await listAccessibleBoardIds(userId);
  if (boardIds.length === 0) return [];

  const boardObjIds = boardIds.map((id) => new mongoose.Types.ObjectId(id));
  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const [boards, memberships, tasks, timeRows] = await Promise.all([
    BoardModel.find({ _id: { $in: boardObjIds } }).select('name color ownerId').lean(),
    BoardMemberModel.find({ boardId: { $in: boardObjIds } }).select('boardId userId').lean(),
    TaskModel.find({ boardId: { $in: boardObjIds } })
      .select('status dueDate assigneeId assigneeIds')
      .lean(),
    TimeEntryModel.aggregate<{ _id: mongoose.Types.ObjectId; seconds: number }>([
      { $match: { boardId: { $in: boardObjIds } } },
      { $group: { _id: '$userId', seconds: { $sum: '$durationSeconds' } } },
    ]),
  ]);

  const boardMetaMap = new Map(
    boards.map((b) => [b._id.toString(), { id: b._id.toString(), name: b.name, color: b.color }]),
  );

  // Collect all unique collaborators and the boards they participate in.
  const memberBoards = new Map<string, Map<string, { id: string; name: string; color: string }>>();
  const ensureMember = (uid: string, boardId: string) => {
    const meta = boardMetaMap.get(boardId);
    if (!meta) return;
    let map = memberBoards.get(uid);
    if (!map) {
      map = new Map();
      memberBoards.set(uid, map);
    }
    map.set(boardId, meta);
  };

  for (const b of boards) {
    ensureMember(b.ownerId.toString(), b._id.toString());
  }
  for (const m of memberships) {
    ensureMember(m.userId.toString(), m.boardId.toString());
  }

  const allUserIds = [...memberBoards.keys()];
  const users = await UserModel.find({ _id: { $in: allUserIds } })
    .select('name email teamRole avatarUrl')
    .lean();
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  const statsMap = new Map<
    string,
    { active: number; completed: number; overdue: number }
  >();
  for (const task of tasks) {
    const ids =
      task.assigneeIds && task.assigneeIds.length > 0
        ? task.assigneeIds.map((id) => id.toString())
        : task.assigneeId
          ? [task.assigneeId.toString()]
          : [];
    const isDone = task.status === TaskStatus.DONE;
    const isOverdue = !isDone && Boolean(task.dueDate && task.dueDate < startOfToday);

    for (const uid of new Set(ids)) {
      const current = statsMap.get(uid) ?? { active: 0, completed: 0, overdue: 0 };
      if (isDone) current.completed += 1;
      else current.active += 1;
      if (isOverdue) current.overdue += 1;
      statsMap.set(uid, current);
    }
  }

  const timeMap = new Map(timeRows.map((r) => [r._id.toString(), r.seconds]));

  return allUserIds
    .map((uid): WorkspaceTeamMemberDto | null => {
      const u = userMap.get(uid);
      if (!u) return null;
      const stats = statsMap.get(uid) ?? { active: 0, completed: 0, overdue: 0 };
      return {
        userId: uid,
        name: u.name,
        email: u.email,
        teamRole: (u.teamRole as TeamRole | undefined) ?? TeamRole.FULLSTACK_ENGINEER,
        avatarUrl: u.avatarUrl ?? null,
        boards: [...(memberBoards.get(uid)?.values() ?? [])],
        activeTasks: stats.active,
        completedTasks: stats.completed,
        overdueTasks: stats.overdue,
        totalTimeSeconds: timeMap.get(uid) ?? 0,
      };
    })
    .filter((row): row is WorkspaceTeamMemberDto => Boolean(row))
    .sort((a, b) => b.activeTasks + b.completedTasks - (a.activeTasks + a.completedTasks));
}

export async function getWorkspaceActivity(
  userId: string,
  query: ActivityQueryInput,
): Promise<ActivityFeedItemDto[]> {
  let boardIds: string[];
  if (query.boardId) {
    await requireBoardPermission(query.boardId, userId, BoardPermission.VIEW_BOARD);
    boardIds = [query.boardId];
  } else {
    boardIds = await listAccessibleBoardIds(userId);
  }

  if (boardIds.length === 0) return [];
  const boardObjIds = boardIds.map((id) => new mongoose.Types.ObjectId(id));
  const perSource = Math.min(query.limit ?? 40, 40);

  const [boards, tasks, comments, entries, members] = await Promise.all([
    BoardModel.find({ _id: { $in: boardObjIds } }).select('name color').lean(),
    TaskModel.find({ boardId: { $in: boardObjIds } })
      .sort({ updatedAt: -1 })
      .limit(perSource)
      .select('title boardId updatedBy createdAt updatedAt')
      .lean(),
    TaskCommentModel.find({ boardId: { $in: boardObjIds } })
      .sort({ createdAt: -1 })
      .limit(perSource)
      .select('body boardId authorId taskId createdAt')
      .lean(),
    TimeEntryModel.find({ boardId: { $in: boardObjIds } })
      .sort({ startedAt: -1 })
      .limit(perSource)
      .select('boardId userId durationSeconds endedAt note startedAt')
      .lean(),
    BoardMemberModel.find({ boardId: { $in: boardObjIds } })
      .sort({ createdAt: -1 })
      .limit(perSource)
      .select('boardId userId createdAt')
      .lean(),
  ]);

  const boardMap = new Map(
    boards.map((b) => [b._id.toString(), { name: b.name, color: b.color }]),
  );

  const actorIds = new Set<string>();
  tasks.forEach((t) => actorIds.add(t.updatedBy.toString()));
  comments.forEach((c) => actorIds.add(c.authorId.toString()));
  entries.forEach((e) => actorIds.add(e.userId.toString()));
  members.forEach((m) => actorIds.add(m.userId.toString()));

  const users = await UserModel.find({ _id: { $in: [...actorIds] } })
    .select('name avatarUrl')
    .lean();
  const userMap = new Map(
    users.map((u) => [
      u._id.toString(),
      { id: u._id.toString(), name: u.name, avatarUrl: u.avatarUrl ?? null },
    ]),
  );

  const items: ActivityFeedItemDto[] = [];

  for (const t of tasks) {
    const bId = t.boardId.toString();
    const b = boardMap.get(bId);
    const isNew = Math.abs(t.updatedAt.getTime() - t.createdAt.getTime()) < 2000;
    items.push({
      id: `task:${t._id.toString()}`,
      kind: 'task',
      title: isNew ? `Created task "${t.title}"` : `Updated task "${t.title}"`,
      description: b?.name ?? 'Board',
      boardId: bId,
      boardName: b?.name ?? 'Board',
      boardColor: b?.color ?? '#0F766E',
      actor: userMap.get(t.updatedBy.toString()) ?? null,
      timestamp: t.updatedAt.toISOString(),
    });
  }

  for (const c of comments) {
    const bId = c.boardId.toString();
    const b = boardMap.get(bId);
    items.push({
      id: `comment:${c._id.toString()}`,
      kind: 'comment',
      title: 'Posted a comment',
      description: c.body.slice(0, 140),
      boardId: bId,
      boardName: b?.name ?? 'Board',
      boardColor: b?.color ?? '#0F766E',
      actor: userMap.get(c.authorId.toString()) ?? null,
      timestamp: c.createdAt.toISOString(),
    });
  }

  for (const e of entries) {
    const bId = e.boardId.toString();
    const b = boardMap.get(bId);
    const mins = Math.max(1, Math.round(e.durationSeconds / 60));
    items.push({
      id: `timer:${e._id.toString()}`,
      kind: 'timer',
      title: e.endedAt ? `Logged ${mins}m work session` : 'Started a live timer',
      description: e.note || (b?.name ?? 'Board'),
      boardId: bId,
      boardName: b?.name ?? 'Board',
      boardColor: b?.color ?? '#0F766E',
      actor: userMap.get(e.userId.toString()) ?? null,
      timestamp: e.startedAt.toISOString(),
    });
  }

  for (const m of members) {
    const bId = m.boardId.toString();
    const b = boardMap.get(bId);
    items.push({
      id: `member:${m._id.toString()}`,
      kind: 'member',
      title: `Joined "${b?.name ?? 'Board'}"`,
      description: 'Added as board collaborator',
      boardId: bId,
      boardName: b?.name ?? 'Board',
      boardColor: b?.color ?? '#0F766E',
      actor: userMap.get(m.userId.toString()) ?? null,
      timestamp: m.createdAt.toISOString(),
    });
  }

  return items
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, query.limit ?? 40);
}
