import type { BoardPermission, BoardRole } from '../../constants/enums';
import { api } from '../../lib/api';
import type { ApiSuccess } from '../../types/api.types';
import type { InviteMemberFormValues } from './member.schema';
import type { BoardMemberDto, UserSearchResponse } from './member.types';

export interface SearchUsersParams {
  q?: string;
  page?: number;
  limit?: number;
  excludeBoardId?: string;
}

export async function searchUsersApi(
  params: SearchUsersParams,
): Promise<UserSearchResponse> {
  const res = await api.get<ApiSuccess<UserSearchResponse>>('/users/search', {
    params: {
      q: params.q?.trim() || undefined,
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      excludeBoardId: params.excludeBoardId || undefined,
    },
  });
  return res.data.data;
}

export async function listBoardMembersApi(boardId: string): Promise<BoardMemberDto[]> {
  const res = await api.get<ApiSuccess<{ members: BoardMemberDto[] }>>(
    `/boards/${boardId}/members`,
  );
  return res.data.data.members;
}

export async function inviteMemberApi(
  boardId: string,
  input: InviteMemberFormValues,
): Promise<BoardMemberDto> {
  const res = await api.post<ApiSuccess<{ member: BoardMemberDto }>>(
    `/boards/${boardId}/members`,
    input,
  );
  return res.data.data.member;
}

export async function updateMemberRoleApi(
  boardId: string,
  userId: string,
  patch: { role?: BoardRole; permissions?: BoardPermission[] },
): Promise<BoardMemberDto> {
  const res = await api.patch<ApiSuccess<{ member: BoardMemberDto }>>(
    `/boards/${boardId}/members/${userId}`,
    patch,
  );
  return res.data.data.member;
}

export async function removeMemberApi(
  boardId: string,
  userId: string,
): Promise<{ boardId: string; userId: string }> {
  const res = await api.delete<ApiSuccess<{ boardId: string; userId: string }>>(
    `/boards/${boardId}/members/${userId}`,
  );
  return res.data.data;
}
