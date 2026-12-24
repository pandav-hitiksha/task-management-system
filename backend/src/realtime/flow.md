# Backend Realtime (`backend/src/realtime`)

## Purpose
Socket.IO server providing JWT-authenticated real-time board sync, live room access control, and ephemeral online presence.

## Files
- `events.ts` — Centralized `SocketEvent` constants shared across emitters and tests.
- `socket.ts` — Socket.IO init, JWT handshake auth, `user:<id>` & `board:<id>` rooms, presence deduplication, and `emitToBoard` / `emitToUser` / `kickUserFromBoard` helpers.
- `socket.test.ts` — WebSocket integration tests verifying auth rejection, unauthorized join blocking, and live `task:created` delivery.

## Flow
```text
Client WS connect -> JWT handshake -> auto-join accessible rooms -> board mutations emit -> live client updates
```
