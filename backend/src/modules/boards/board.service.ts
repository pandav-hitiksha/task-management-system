import mongoose from 'mongoose';
import {
  BoardPermission,
  BoardRole,
} from '../../constants/enums.js';
import { BoardModel, type IBoard } from '../../models/board.model.js';
import { BoardMemberModel } from '../../models/boardMember.model.js';
import { TaskModel } from '../../models/task.model.js';
import { TaskCommentModel } from '../../models/taskComment.model.js';
import { TimeEntryModel } from '../../models/timeEntry.model.js';
import { UserModel } from '../../models/user.model.js';
import { emitToBoard } from '../../realtime/socket.js';
import { SocketEvent } from '../../realtime/events.js';
import {
  normalizePermissions,
  requireBoardPermission,
  requireBoardRole,
} from './board.access.js';
import type { CreateBoardInput, UpdateBoardInput } from './board.schema.js';

export interface BoardDto {
  id: string;
  name: string;
  description: string;
  color: string;
  ownerId: string;
  ownerName: string;
  role: BoardRole;
  permissions: BoardPermission[];
  position: number;
  taskCount: number;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

const POSITION_STEP = 1024;

function toBoardDto(
  board: IBoard,
  role: BoardRole,
  permissions: BoardPermission[],
  ownerName: string,
  taskCount = 0,
  memberCount = 1,
): BoardDto {
  return {
    id: board._id.toString(),
    name: board.name,
    description: board.description ?? '',
    color: board.color,
    ownerId: board.ownerId.toString(),
    ownerName,
    role,
    permissions,
    position: board.position,
    taskCount,
    memberCount,
    createdAt: board.createdAt.toISOString(),
    updatedAt: board.updatedAt.toISOString(),
  };
}

async function getBoardCounts(boardIds: string[]): Promise<{
  taskMap: Map<string, number>;
  memberMap: Map<string, number>;
}> {
  const taskMap = new Map<string, number>();
  const memberMap = new Map<string, number>();
  if (boardIds.length === 0) return { taskMap, memberMap };

  const boardObjIds = boardIds.map((id) => new mongoose.Types.ObjectId(id));
  const [taskRows, memberRows] = await Promise.all([
    TaskModel.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      { $match: { boardId: { $in: boardObjIds } } },
      { $group: { _id: '$boardId', count: { $sum: 1 } } },
    ]),
    BoardMemberModel.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      { $match: { boardId: { $in: boardObjIds } } },
      { $group: { _id: '$boardId', count: { $sum: 1 } } },
    ]),
  ]);

  for (const row of taskRows) taskMap.set(row._id.toString(), row.count);
  for (const row of memberRows) memberMap.set(row._id.toString(), row.count);
  return { taskMap, memberMap };
}

async function getOwnerNameMap(ownerIds: string[]): Promise<Map<string, string>> {
  const uniqueIds = [...new Set(ownerIds)];
  const map = new Map<string, string>();
  if (uniqueIds.length === 0) return map;

  const owners = await UserModel.find({ _id: { $in: uniqueIds } })
    .select('name')
    .lean();
  for (const owner of owners) {
    map.set(owner._id.toString(), owner.name);
  }
  return map;
}

export async function listUserBoards(userId: string): Promise<BoardDto[]> {
  const [ownedBoards, memberships] = await Promise.all([
    BoardModel.find({ ownerId: userId }).sort({ position: 1, createdAt: 1 }),
    BoardMemberModel.find({ userId }).select('boardId role permissions').lean(),
  ]);

  const sharedRoleMap = new Map<string, BoardRole>();
  const sharedPermsMap = new Map<string, BoardPermission[]>();
  for (const m of memberships) {
    sharedRoleMap.set(m.boardId.toString(), m.role);
    sharedPermsMap.set(m.boardId.toString(), normalizePermissions(m.role, m.permissions));
  }

  const sharedIds = [...sharedRoleMap.keys()];
  const sharedBoards =
    sharedIds.length > 0
      ? await BoardModel.find({ _id: { $in: sharedIds } }).sort({ position: 1, createdAt: 1 })
      : [];

  const allBoards = [...ownedBoards, ...sharedBoards];
  const boardIds = allBoards.map((b) => b._id.toString());
  const ownerIds = allBoards.map((b) => b.ownerId.toString());

  const [{ taskMap, memberMap }, ownerMap] = await Promise.all([
    getBoardCounts(boardIds),
    getOwnerNameMap(ownerIds),
  ]);

  return allBoards.map((board) => {
    const id = board._id.toString();
    const isOwner = board.ownerId.toString() === userId;
    const role = isOwner ? BoardRole.OWNER : (sharedRoleMap.get(id) ?? BoardRole.READ);
    const permissions = isOwner
      ? normalizePermissions(BoardRole.OWNER)
      : (sharedPermsMap.get(id) ?? normalizePermissions(BoardRole.READ));
    return toBoardDto(
      board,
      role,
      permissions,
      ownerMap.get(board.ownerId.toString()) ?? 'Owner',
      taskMap.get(id) ?? 0,
      1 + (memberMap.get(id) ?? 0),
    );
  });
}

export async function getBoardById(boardId: string, userId: string): Promise<BoardDto> {
  const { board, role, permissions } = await requireBoardPermission(
    boardId,
    userId,
    BoardPermission.VIEW_BOARD,
  );
  const [owner, taskCount, sharedCount] = await Promise.all([
    UserModel.findById(board.ownerId).select('name').lean(),
    TaskModel.countDocuments({ boardId: board._id }),
    BoardMemberModel.countDocuments({ boardId: board._id }),
  ]);
  return toBoardDto(board, role, permissions, owner?.name ?? 'Owner', taskCount, 1 + sharedCount);
}

export async function createBoard(
  userId: string,
  input: CreateBoardInput,
): Promise<BoardDto> {
  const lastBoard = await BoardModel.findOne({ ownerId: userId })
    .sort({ position: -1 })
    .select('position')
    .lean();

  const position = (lastBoard?.position ?? 0) + POSITION_STEP;

  const [board, owner] = await Promise.all([
    BoardModel.create({
      name: input.name,
      description: input.description,
      color: input.color,
      ownerId: userId,
      position,
    }),
    UserModel.findById(userId).select('name').lean(),
  ]);

  return toBoardDto(
    board,
    BoardRole.OWNER,
    normalizePermissions(BoardRole.OWNER),
    owner?.name ?? 'Owner',
    0,
    1,
  );
}

export async function updateBoard(
  boardId: string,
  userId: string,
  input: UpdateBoardInput,
): Promise<BoardDto> {
  const { board, role, permissions } = await requireBoardPermission(
    boardId,
    userId,
    BoardPermission.EDIT_BOARD,
  );

  if (input.name !== undefined) board.name = input.name;
  if (input.description !== undefined) board.description = input.description;
  if (input.color !== undefined) board.color = input.color;

  await board.save();
  const [owner, taskCount, sharedCount] = await Promise.all([
    UserModel.findById(board.ownerId).select('name').lean(),
    TaskModel.countDocuments({ boardId: board._id }),
    BoardMemberModel.countDocuments({ boardId: board._id }),
  ]);
  const dto = toBoardDto(
    board,
    role,
    permissions,
    owner?.name ?? 'Owner',
    taskCount,
    1 + sharedCount,
  );
  emitToBoard(boardId, SocketEvent.BOARD_UPDATED, { boardId, actorId: userId, board: dto });
  return dto;
}

export async function deleteBoard(boardId: string, userId: string): Promise<{ id: string }> {
  const { board } = await requireBoardRole(boardId, userId, BoardRole.OWNER);
  emitToBoard(boardId, SocketEvent.BOARD_DELETED, { boardId, actorId: userId });
  await Promise.all([
    TaskModel.deleteMany({ boardId: board._id }),
    TaskCommentModel.deleteMany({ boardId: board._id }),
    TimeEntryModel.deleteMany({ boardId: board._id }),
    BoardMemberModel.deleteMany({ boardId: board._id }),
    board.deleteOne(),
  ]);
  return { id: board._id.toString() };
}
