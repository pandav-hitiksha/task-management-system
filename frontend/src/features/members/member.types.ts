import type { BoardPermission, BoardRole } from '../../constants/enums';

export interface BoardMemberDto {
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: BoardRole;
  permissions: BoardPermission[];
  isOwner: boolean;
  joinedAt: string;
}

export interface DirectoryUserDto {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface UserSearchPagination {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export interface UserSearchResponse {
  users: DirectoryUserDto[];
  pagination: UserSearchPagination;
}
