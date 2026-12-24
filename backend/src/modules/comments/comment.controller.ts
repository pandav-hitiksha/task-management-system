import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import {
  createTaskComment,
  deleteTaskComment,
  listTaskComments,
} from './comment.service.js';

export async function listCommentsController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const comments = await listTaskComments(req.params.taskId, req.userId);
  sendSuccess(res, { comments });
}

export async function createCommentController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const comment = await createTaskComment(req.params.taskId, req.userId, req.body);
  sendSuccess(res, { comment }, 201);
}

export async function deleteCommentController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const result = await deleteTaskComment(req.params.commentId, req.userId);
  sendSuccess(res, result);
}
