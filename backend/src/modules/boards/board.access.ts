import {
  BOARD_PERMISSION_VALUES,
  BoardPermission,
  BoardRole,
  ROLE_DEFAULT_PERMISSIONS,
} from '../../constants/enums.js';
import { BoardModel, type IBoard } from '../../models/board.model.js';
import { BoardMemberModel } from '../../models/boardMember.model.js';
import { AppError } from '../../utils/AppError.js';
import { hasRole } from '../../utils/permissions.js';

export interface ResolvedBoardAccess {
  board: IBoard;
  role: BoardRole;
  permissions: BoardPermission[];
}

export function normalizePermissions(
  role: BoardRole,
  rawPermissions?: BoardPermission[] | null,
): BoardPermission[] {
  if (role === BoardRole.OWNER) return [...BOARD_PERMISSION_VALUES];
  const base =
    rawPermissions && rawPermissions.length > 0
      ? rawPermissions
      : ROLE_DEFAULT_PERMISSIONS[role];
  const set = new Set<BoardPermission>(base);
  set.add(BoardPermission.VIEW_BOARD);
  return [...set].sort((a, b) => a - b);
}

// Single authoritative RBAC + granular permission check for owners and members.
export async function resolveBoardAccess(
  boardId: string,
  userId: string,
): Promise<ResolvedBoardAccess | null> {
  const board = await BoardModel.findById(boardId);
  if (!board) return null;

  if (board.ownerId.toString() === userId) {
    return {
      board,
      role: BoardRole.OWNER,
      permissions: [...BOARD_PERMISSION_VALUES],
    };
  }

  const membership = await BoardMemberModel.findOne({
    boardId: board._id,
    userId,
  })
    .select('role permissions')
    .lean();

  if (!membership) return null;
  return {
    board,
    role: membership.role,
    permissions: normalizePermissions(membership.role, membership.permissions),
  };
}

export async function listAccessibleBoardIds(userId: string): Promise<string[]> {
  const [owned, memberships] = await Promise.all([
    BoardModel.find({ ownerId: userId }).select('_id').lean(),
    BoardMemberModel.find({ userId }).select('boardId').lean(),
  ]);

  const idSet = new Set<string>();
  for (const b of owned) idSet.add(b._id.toString());
  for (const m of memberships) idSet.add(m.boardId.toString());
  return [...idSet];
}

export async function requireBoardRole(
  boardId: string,
  userId: string,
  requiredRole: BoardRole,
): Promise<ResolvedBoardAccess> {
  const access = await resolveBoardAccess(boardId, userId);
  if (!access) {
    throw AppError.notFound('Board not found');
  }
  if (!hasRole(access.role, requiredRole)) {
    throw AppError.forbidden(
      'You do not have permission to perform this action on this board',
    );
  }
  return access;
}

export async function requireBoardPermission(
  boardId: string,
  userId: string,
  permission: BoardPermission,
): Promise<ResolvedBoardAccess> {
  const access = await resolveBoardAccess(boardId, userId);
  if (!access) {
    throw AppError.notFound('Board not found');
  }
  if (access.role === BoardRole.OWNER || access.permissions.includes(permission)) {
    return access;
  }
  throw AppError.forbidden(
    'You do not have permission to perform this action on this board',
  );
}
