import type { FilterQuery } from 'mongoose';
import { BoardModel } from '../../models/board.model.js';
import { BoardMemberModel } from '../../models/boardMember.model.js';
import { UserModel, type IUser } from '../../models/user.model.js';
import type { SearchUsersQuery } from './user.schema.js';

export interface UserDirectoryItem {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function searchUsers(
  query: SearchUsersQuery,
): Promise<{
  users: UserDirectoryItem[];
  pagination: { page: number; limit: number; total: number; hasMore: boolean };
}> {
  const filter: FilterQuery<IUser> = {};

  if (query.excludeBoardId) {
    const [board, members] = await Promise.all([
      BoardModel.findById(query.excludeBoardId).select('ownerId').lean(),
      BoardMemberModel.find({ boardId: query.excludeBoardId }).select('userId').lean(),
    ]);
    const excludedIds = new Set<string>();
    if (board) excludedIds.add(board.ownerId.toString());
    for (const m of members) excludedIds.add(m.userId.toString());
    if (excludedIds.size > 0) {
      filter._id = { $nin: [...excludedIds] };
    }
  }

  if (query.q) {
    const regex = { $regex: escapeRegex(query.q), $options: 'i' };
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const skip = (query.page - 1) * query.limit;
  const [users, total] = await Promise.all([
    UserModel.find(filter)
      .select('name email avatarUrl')
      .sort({ name: 1, email: 1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    UserModel.countDocuments(filter),
  ]);

  return {
    users: users.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      avatarUrl: u.avatarUrl ?? null,
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      hasMore: skip + users.length < total,
    },
  };
}
