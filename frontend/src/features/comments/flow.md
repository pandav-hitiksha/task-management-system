# Comments Feature (`frontend/src/features/comments`)

## Purpose
Task discussion thread rendered inside `TaskFormModal` with real-time updates and Enter-to-send composer.

## Files
- `comment.types.ts` — `TaskCommentDto` and `CommentAuthor` types.
- `comment.api.ts` — Axios calls to `/tasks/:taskId/comments` and `/comments/:commentId`.
- `useComments.ts` — TanStack Query hooks for task comment CRUD.
- `TaskCommentsPanel.tsx` — Scrollable comment list with avatars, timestamps, author/owner delete, and composer.

## Flow
```text
TaskFormModal -> TaskCommentsPanel -> useComments -> /tasks/:taskId/comments (live synced via Socket.IO)
```
