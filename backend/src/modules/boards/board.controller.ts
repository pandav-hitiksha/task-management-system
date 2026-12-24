import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import {
  createBoard,
  deleteBoard,
  getBoardById,
  listUserBoards,
  updateBoard,
} from './board.service.js';

function getUserId(req: Request): string {
  if (!req.userId) throw AppError.unauthorized();
  return req.userId;
}

export async function listBoardsController(req: Request, res: Response) {
  const boards = await listUserBoards(getUserId(req));
  sendSuccess(res, { boards });
}

export async function getBoardController(req: Request, res: Response) {
  const board = await getBoardById(req.params.boardId, getUserId(req));
  sendSuccess(res, { board });
}

export async function createBoardController(req: Request, res: Response) {
  const board = await createBoard(getUserId(req), req.body);
  sendSuccess(res, { board }, 201);
}

export async function updateBoardController(req: Request, res: Response) {
  const board = await updateBoard(req.params.boardId, getUserId(req), req.body);
  sendSuccess(res, { board });
}

export async function deleteBoardController(req: Request, res: Response) {
  const result = await deleteBoard(req.params.boardId, getUserId(req));
  sendSuccess(res, result);
}
