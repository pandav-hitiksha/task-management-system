import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import type { TaskQueryInput } from './task.schema.js';
import {
  bulkUpdateTasks,
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  moveTask,
  updateTask,
} from './task.service.js';

function getUserId(req: Request): string {
  if (!req.userId) throw AppError.unauthorized();
  return req.userId;
}

export async function listTasksController(req: Request, res: Response) {
  const query: TaskQueryInput = {
    ...(req.query as unknown as TaskQueryInput),
    ...(req.params.boardId ? { boardId: req.params.boardId } : {}),
  };
  const tasks = await listTasks(getUserId(req), query);
  sendSuccess(res, { tasks });
}

export async function getTaskController(req: Request, res: Response) {
  const task = await getTaskById(req.params.taskId, getUserId(req));
  sendSuccess(res, { task });
}

export async function createTaskController(req: Request, res: Response) {
  const task = await createTask(req.params.boardId, getUserId(req), req.body);
  sendSuccess(res, { task }, 201);
}

export async function updateTaskController(req: Request, res: Response) {
  const task = await updateTask(req.params.taskId, getUserId(req), req.body);
  sendSuccess(res, { task });
}

export async function deleteTaskController(req: Request, res: Response) {
  const result = await deleteTask(req.params.taskId, getUserId(req));
  sendSuccess(res, result);
}

export async function bulkUpdateTasksController(req: Request, res: Response) {
  const result = await bulkUpdateTasks(getUserId(req), req.body);
  sendSuccess(res, result);
}

export async function moveTaskController(req: Request, res: Response) {
  const task = await moveTask(req.params.taskId, getUserId(req), req.body);
  sendSuccess(res, { task });
}
