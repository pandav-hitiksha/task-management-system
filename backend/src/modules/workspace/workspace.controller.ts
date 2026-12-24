import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import type { ActivityQueryInput } from './workspace.schema.js';
import { getWorkspaceActivity, getWorkspaceTeam } from './workspace.service.js';

export async function getWorkspaceTeamController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const members = await getWorkspaceTeam(req.userId);
  sendSuccess(res, { members });
}

export async function getWorkspaceActivityController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const items = await getWorkspaceActivity(
    req.userId,
    req.query as unknown as ActivityQueryInput,
  );
  sendSuccess(res, { items });
}
