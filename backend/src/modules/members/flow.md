# Members Module (`backend/src/modules/members`)

## Purpose
Manages board sharing by email, numeric `BoardRole` presets (`READ=1`, `WRITE=2`), granular `BoardPermission` arrays, and member removal.

## Files
- `member.schema.ts` — Zod validation for invite email, role preset, granular `permissions`, and `:userId` param.
- `member.service.ts` — `MANAGE_MEMBERS`-gated sharing logic + real-time Socket.IO room join/kick & event broadcasts.
- `member.controller.ts` — Express handlers returning standardized API envelopes.
- `member.test.ts` — RBAC & granular permission matrix tests covering `OWNER`, `WRITE`, `READ`, custom permission sets, dual-board cross-move `403`/`200`, dynamic upgrade, and revocation.

## Flow
```text
/api/v1/boards/:boardId/members -> authenticate -> validate -> requireBoardPermission -> BoardMemberModel + Socket.IO
```
