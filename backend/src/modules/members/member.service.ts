import {
  BOARD_PERMISSION_VALUES,
  BoardPermission,
  BoardRole,
  NotificationType,
  ROLE_DEFAULT_PERMISSIONS,
} from '../../constants/enums.js';
import { BoardMemberModel } from '../../models/boardMember.model.js';
import { UserModel } from '../../models/user.model.js';
import { SocketEvent } from '../../realtime/events.js';
import {
  emitToBoard,
  emitToUser,
  joinUserSocketsToBoard,
  kickUserFromBoard,
} from '../../realtime/socket.js';
import { AppError } from '../../utils/AppError.js';
import {
  normalizePermissions,
  requireBoardPermission,
} from '../boards/board.access.js';
import { createNotifications } from '../notifications/notification.service.js';
import type { InviteMemberInput, UpdateMemberRoleInput } from './member.schema.js';

export interface BoardMemberDto {
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: BoardRole;
  permissions: BoardPermission[];
  isOwner: boolean;
  joinedAt: string;
}

export async function listBoardMembers(
  boardId: string,
  requesterId: string,
): Promise<BoardMemberDto[]> {
  const { board } = await requireBoardPermission(
    boardId,
    requesterId,
    BoardPermission.VIEW_BOARD,
  );

  const [owner, memberships] = await Promise.all([
    UserModel.findById(board.ownerId).select('name email avatarUrl createdAt').lean(),
    BoardMemberModel.find({ boardId: board._id }).sort({ createdAt: 1 }).lean(),
  ]);

  const memberIds = memberships.map((m) => m.userId);
  const memberUsers =
    memberIds.length > 0
      ? await UserModel.find({ _id: { $in: memberIds } })
          .select('name email avatarUrl')
          .lean()
      : [];
  const userMap = new Map(memberUsers.map((u) => [u._id.toString(), u]));

  const result: BoardMemberDto[] = [];
  if (owner) {
    result.push({
      userId: owner._id.toString(),
      name: owner.name,
      email: owner.email,
      avatarUrl: owner.avatarUrl ?? null,
      role: BoardRole.OWNER,
      permissions: [...BOARD_PERMISSION_VALUES],
      isOwner: true,
      joinedAt: board.createdAt.toISOString(),
    });
  }

  for (const m of memberships) {
    const user = userMap.get(m.userId.toString());
    if (!user) continue;
    result.push({
      userId: user._id.toString(),
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl ?? null,
      role: m.role,
      permissions: normalizePermissions(m.role, m.permissions),
      isOwner: false,
      joinedAt: m.createdAt.toISOString(),
    });
  }

  return result;
}

export async function inviteMember(
  boardId: string,
  actorId: string,
  input: InviteMemberInput,
): Promise<BoardMemberDto> {
  const { board } = await requireBoardPermission(
    boardId,
    actorId,
    BoardPermission.MANAGE_MEMBERS,
  );

  const targetUser = await UserModel.findOne({ email: input.email })
    .select('name email avatarUrl')
    .lean();
  if (!targetUser) {
    throw AppError.notFound('No registered user found with this email address');
  }

  const targetId = targetUser._id.toString();
  if (targetId === board.ownerId.toString()) {
    throw AppError.badRequest('Board owner already has full access');
  }

  const existing = await BoardMemberModel.findOne({
    boardId: board._id,
    userId: targetUser._id,
  }).lean();
  if (existing) {
    throw AppError.conflict('This user already has access to the board');
  }

  const permissions = normalizePermissions(
    input.role,
    input.permissions ?? ROLE_DEFAULT_PERMISSIONS[input.role],
  );

  const membership = await BoardMemberModel.create({
    boardId: board._id,
    userId: targetUser._id,
    role: input.role,
    permissions,
    invitedBy: actorId,
  });

  const dto: BoardMemberDto = {
    userId: targetId,
    name: targetUser.name,
    email: targetUser.email,
    avatarUrl: targetUser.avatarUrl ?? null,
    role: membership.role,
    permissions,
    isOwner: false,
    joinedAt: membership.createdAt.toISOString(),
  };

  joinUserSocketsToBoard(targetId, boardId);
  emitToBoard(boardId, SocketEvent.MEMBER_ADDED, { boardId, actorId, member: dto });
  emitToUser(targetId, SocketEvent.BOARD_INVITED, {
    boardId,
    boardName: board.name,
    role: membership.role,
    permissions,
  });
  await createNotifications({
    recipientIds: [targetId],
    actorId,
    type: NotificationType.BOARD_INVITED,
    title: `Added to "${board.name}"`,
    message: `You were granted access to collaborate on this board.`,
    boardId,
  });

  return dto;
}

export async function updateMemberRole(
  boardId: string,
  actorId: string,
  targetUserId: string,
  input: UpdateMemberRoleInput,
): Promise<BoardMemberDto> {
  const { board } = await requireBoardPermission(
    boardId,
    actorId,
    BoardPermission.MANAGE_MEMBERS,
  );

  if (targetUserId === board.ownerId.toString()) {
    throw AppError.badRequest('The board owner role cannot be changed');
  }

  const membership = await BoardMemberModel.findOne({
    boardId: board._id,
    userId: targetUserId,
  });
  if (!membership) {
    throw AppError.notFound('Member not found on this board');
  }

  if (input.role !== undefined) {
    membership.role = input.role;
    membership.permissions = normalizePermissions(
      input.role,
      input.permissions ?? ROLE_DEFAULT_PERMISSIONS[input.role],
    );
  } else if (input.permissions !== undefined) {
    membership.permissions = normalizePermissions(membership.role, input.permissions);
  }
  await membership.save();

  const targetUser = await UserModel.findById(targetUserId)
    .select('name email avatarUrl')
    .lean();
  if (!targetUser) {
    throw AppError.notFound('User account not found');
  }

  const dto: BoardMemberDto = {
    userId: targetUserId,
    name: targetUser.name,
    email: targetUser.email,
    avatarUrl: targetUser.avatarUrl ?? null,
    role: membership.role,
    permissions: membership.permissions,
    isOwner: false,
    joinedAt: membership.createdAt.toISOString(),
  };

  emitToBoard(boardId, SocketEvent.MEMBER_ROLE_UPDATED, {
    boardId,
    actorId,
    userId: targetUserId,
    role: membership.role,
    permissions: membership.permissions,
  });
  emitToUser(targetUserId, SocketEvent.MEMBER_ROLE_UPDATED, {
    boardId,
    boardName: board.name,
    role: membership.role,
    permissions: membership.permissions,
  });
  await createNotifications({
    recipientIds: [targetUserId],
    actorId,
    type: NotificationType.ROLE_UPDATED,
    title: `Permissions updated on "${board.name}"`,
    message: `Your board access settings were updated.`,
    boardId,
  });

  return dto;
}

export async function removeMember(
  boardId: string,
  actorId: string,
  targetUserId: string,
): Promise<{ boardId: string; userId: string }> {
  const { board } = await requireBoardPermission(
    boardId,
    actorId,
    BoardPermission.MANAGE_MEMBERS,
  );

  if (targetUserId === board.ownerId.toString()) {
    throw AppError.badRequest('The board owner cannot be removed');
  }

  const deleted = await BoardMemberModel.findOneAndDelete({
    boardId: board._id,
    userId: targetUserId,
  });
  if (!deleted) {
    throw AppError.notFound('Member not found on this board');
  }

  emitToBoard(boardId, SocketEvent.MEMBER_REMOVED, {
    boardId,
    actorId,
    userId: targetUserId,
  });
  emitToUser(targetUserId, SocketEvent.BOARD_ACCESS_REVOKED, {
    boardId,
    boardName: board.name,
  });
  await createNotifications({
    recipientIds: [targetUserId],
    actorId,
    type: NotificationType.ACCESS_REVOKED,
    title: `Access removed from "${board.name}"`,
    message: `You no longer have access to this board.`,
  });
  kickUserFromBoard(targetUserId, boardId);

  return { boardId, userId: targetUserId };
}
