# Realtime Feature (`frontend/src/features/realtime`)

## Purpose
Connects the frontend to the authenticated Socket.IO server for live board/task/member updates and collaborator presence.

## Files
- `SocketContext.tsx` — Opens JWT-authenticated socket, invalidates TanStack Query caches on remote events, skips self-echoes, and handles live invites/revocations.
- `SyncIndicator.tsx` — Subtle `Live` / `Syncing` / `Offline` pill in the top header.
- `BoardPresenceStack.tsx` — Overlapping avatar stack showing collaborators currently viewing a board.

## Flow
```text
AuthProvider -> SocketProvider -> live events invalidate query caches -> UI updates without refresh
```
