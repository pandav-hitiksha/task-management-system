import type { BoardPermission, BoardRole } from '../../constants/enums';

export interface BoardDto {
  id: string;
  name: string;
  description: string;
  color: string;
  ownerId: string;
  ownerName: string;
  role: BoardRole;
  permissions: BoardPermission[];
  position: number;
  taskCount: number;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}
