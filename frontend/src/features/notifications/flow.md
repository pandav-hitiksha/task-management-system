# Notifications Feature (`frontend/src/features/notifications`)

## Purpose
Real-time in-app notification center popover in the top-right header with unread count badge and click-to-navigate support.

## Files
- `notification.types.ts` — `NotificationDto` and `NotificationsResponse` types.
- `notification.api.ts` — Axios calls to `/api/v1/notifications`.
- `useNotifications.ts` — TanStack Query hooks for fetching and marking notifications read.
- `NotificationBell.tsx` — Header bell button with unread badge, avatar rows, relative timestamps, and `Mark all read`.

## Flow
```text
SocketContext (notification:new) -> invalidate ['notifications'] -> NotificationBell -> navigate to board
```
