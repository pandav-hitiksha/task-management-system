import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import { getAnalyticsReport } from './report.service.js';

export async function getAnalyticsReportController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const report = await getAnalyticsReport(req.userId, req.query);
  sendSuccess(res, { report });
}
