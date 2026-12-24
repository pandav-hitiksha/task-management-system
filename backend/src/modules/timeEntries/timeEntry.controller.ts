import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import type { TimeLogsQueryInput, TimeReportQueryInput } from './timeEntry.schema.js';
import {
  deleteTimeEntry,
  getTimeReport,
  listActiveUserTimers,
  listTaskTimeEntries,
  listTimesheetEntries,
  startTaskTimer,
  stopTaskTimer,
} from './timeEntry.service.js';

export async function listTimesheetEntriesController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const data = await listTimesheetEntries(
    req.userId,
    req.query as unknown as TimeLogsQueryInput,
  );
  sendSuccess(res, data);
}

export async function listActiveTimersController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const timers = await listActiveUserTimers(req.userId);
  sendSuccess(res, { timers });
}

export async function listTaskTimeEntriesController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const data = await listTaskTimeEntries(req.params.taskId, req.userId);
  sendSuccess(res, data);
}

export async function startTaskTimerController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const entry = await startTaskTimer(req.params.taskId, req.userId, req.body ?? {});
  sendSuccess(res, { entry }, 201);
}

export async function stopTaskTimerController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const entry = await stopTaskTimer(req.params.taskId, req.userId);
  sendSuccess(res, { entry });
}

export async function deleteTimeEntryController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const result = await deleteTimeEntry(req.params.entryId, req.userId);
  sendSuccess(res, result);
}

export async function getTimeReportController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const report = await getTimeReport(
    req.userId,
    req.query as unknown as TimeReportQueryInput,
  );
  sendSuccess(res, { report });
}
