import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import { getDashboardSummary } from './dashboard.service.js';

export async function getDashboardSummaryController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const summary = await getDashboardSummary(req.userId);
  sendSuccess(res, { summary });
}
