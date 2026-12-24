import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response.js';
import type { SearchUsersQuery } from './user.schema.js';
import { searchUsers } from './user.service.js';

export async function searchUsersController(req: Request, res: Response) {
  const result = await searchUsers(req.query as unknown as SearchUsersQuery);
  sendSuccess(res, { users: result.users, pagination: result.pagination });
}
