import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listNotificationsApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
} from './notification.api';

export const notificationsKeys = {
  all: ['notifications'] as const,
};

export function useNotifications(enabled = true) {
  return useQuery({
    queryKey: notificationsKeys.all,
    queryFn: () => listNotificationsApi(20),
    enabled,
    staleTime: 30_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: string) => markNotificationReadApi(notificationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationsKeys.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markAllNotificationsReadApi(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationsKeys.all });
    },
  });
}
