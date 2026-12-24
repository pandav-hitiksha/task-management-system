# Comments Module (`backend/src/modules/comments`)

## Purpose
Per-task discussion thread with real-time Socket.IO broadcasts, author/owner delete rules, and automatic notifications.

## Files
- `comment.schema.ts` — Zod validation for comment body and `:commentId`.
- `comment.service.ts` — Board-access-gated CRUD, real-time emits (`comment:created` / `comment:deleted`), and `TASK_COMMENT` alerts.
- `comment.controller.ts` — Express handlers returning standardized responses.
- `comment.routes.ts` — `DELETE /api/v1/comments/:commentId` (list/create mounted under `/api/v1/tasks/:taskId/comments`).
- `comment.test.ts` — Integration tests for access isolation, notifications, delete ownership, and cascade delete.

## Flow
```text
/tasks/:taskId/comments -> TaskCommentModel + Socket.IO + createNotifications()
```
