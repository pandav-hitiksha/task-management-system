import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import type { NotificationQueryInput } from './notification.schema.js';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notification.service.js';

export async function listNotificationsController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const query = req.query as unknown as NotificationQueryInput;
  const result = await listNotifications(req.userId, query.limit ?? 20);
  sendSuccess(res, result);
}

export async function markNotificationReadController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const notification = await markNotificationRead(req.params.notificationId, req.userId);
  sendSuccess(res, { notification });
}

export async function markAllNotificationsReadController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const result = await markAllNotificationsRead(req.userId);
  sendSuccess(res, result);
}
