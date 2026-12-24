# Notifications Module (`backend/src/modules/notifications`)

## Purpose
Persistent, real-time in-app notifications triggered by assignments, status updates, comments, invites, role updates, and access changes.

## Files
- `notification.schema.ts` — Zod validation for `:notificationId` and query `limit`.
- `notification.service.ts` — Batch insert (never self-notifies), Socket.IO `notification:new` emit, list with unread count, mark one/all read.
- `notification.controller.ts` — Express handlers returning standardized API envelopes.
- `notification.routes.ts` — Authenticated routes mounted at `/api/v1/notifications`.
- `notification.test.ts` — Integration tests for triggers, self-exclusion, and mark-read flows.

## Flow
```text
Service event -> createNotifications() -> NotificationModel + Socket.IO (notification:new) -> GET /notifications
```
