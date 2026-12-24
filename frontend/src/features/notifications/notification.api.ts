import { api } from '../../lib/api';
import type { ApiSuccess } from '../../types/api.types';
import type { NotificationDto, NotificationsResponse } from './notification.types';

export async function listNotificationsApi(limit = 20): Promise<NotificationsResponse> {
  const res = await api.get<ApiSuccess<NotificationsResponse>>('/notifications', {
    params: { limit },
  });
  return res.data.data;
}

export async function markNotificationReadApi(
  notificationId: string,
): Promise<NotificationDto> {
  const res = await api.patch<ApiSuccess<{ notification: NotificationDto }>>(
    `/notifications/${notificationId}/read`,
  );
  return res.data.data.notification;
}

export async function markAllNotificationsReadApi(): Promise<{ updatedCount: number }> {
  const res = await api.patch<ApiSuccess<{ updatedCount: number }>>(
    '/notifications/read-all',
  );
  return res.data.data;
}
