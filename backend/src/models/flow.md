# Backend Models (`backend/src/models`)

## Purpose
Mongoose schemas and TypeScript document interfaces persisted in MongoDB. (Refresh tokens live in Redis with native TTL.)

## Files
- `user.model.ts` — User profile and auth fields (`passwordHash` hidden via `select: false`).
- `passwordResetToken.model.ts` — Single-use hashed password reset tokens with TTL expiry.
- `board.model.ts` — Boards owned by users with color preset, description, and gap-based `position`.
- `boardMember.model.ts` — Collaborator memberships storing numeric `BoardRole` (`READ=1`, `WRITE=2`) with unique `{ boardId, userId }` index.
- `task.model.ts` — Tasks storing numeric `TaskPriority` & `TaskStatus`, `assigneeId`, `dueDate`, and gap-based `position`.

## Flow
```text
Module services -> Mongoose models -> MongoDB collections
```
