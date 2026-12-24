# Users Module (`backend/src/modules/users/`)

Provides authenticated user directory lookup for inviting collaborators to boards.

## Files
- `user.schema.ts`: Zod query validation (`q`, `page`, `limit`, `excludeBoardId`).
- `user.service.ts`: Case-insensitive regex-safe search across `name` and `email` with pagination and board owner/member exclusion.
- `user.controller.ts`: Returns `{ users, pagination }` in the standard success envelope.
- `user.routes.ts`: Mounts authenticated `GET /api/v1/users/search`.
- `user.test.ts`: Integration tests for auth gating, search, pagination, regex escaping, and `excludeBoardId`.

## Flow
1. Request enters `GET /api/v1/users/search` through `authenticate` and `validate`.
2. Service builds a MongoDB filter excluding the board owner and existing `BoardMember` records if `excludeBoardId` is provided.
3. Paginated user summaries (`id`, `name`, `email`, `avatarUrl`) and `{ page, limit, total, hasMore }` are returned.
