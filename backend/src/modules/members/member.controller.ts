import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import {
  inviteMember,
  listBoardMembers,
  removeMember,
  updateMemberRole,
} from './member.service.js';

function getUserId(req: Request): string {
  if (!req.userId) throw AppError.unauthorized();
  return req.userId;
}

export async function listMembersController(req: Request, res: Response) {
  const members = await listBoardMembers(req.params.boardId, getUserId(req));
  sendSuccess(res, { members });
}

export async function inviteMemberController(req: Request, res: Response) {
  const member = await inviteMember(req.params.boardId, getUserId(req), req.body);
  sendSuccess(res, { member }, 201);
}

export async function updateMemberRoleController(req: Request, res: Response) {
  const member = await updateMemberRole(
    req.params.boardId,
    getUserId(req),
    req.params.userId,
    req.body,
  );
  sendSuccess(res, { member });
}

export async function removeMemberController(req: Request, res: Response) {
  const result = await removeMember(req.params.boardId, getUserId(req), req.params.userId);
  sendSuccess(res, result);
}
