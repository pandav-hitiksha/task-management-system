import type { NotificationType } from '../../constants/enums';

export interface NotificationActor {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  boardId: string | null;
  taskId: string | null;
  actor: NotificationActor | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsResponse {
  notifications: NotificationDto[];
  unreadCount: number;
}
