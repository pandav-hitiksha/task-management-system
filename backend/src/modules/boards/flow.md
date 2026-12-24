# Boards Module (`backend/src/modules/boards`)

## Purpose
CRUD lifecycle for user task boards with numeric `BoardRole` ownership enforcement.

## Files
- `board.access.ts` — Central `resolveBoardAccess()` & `requireBoardRole()` (Module 5 plugs shared `BoardMember` lookup here).
- `board.schema.ts` — Zod validation for create, update, and `:boardId` param.
- `board.service.ts` — Board DB operations returning `BoardDto` with numeric `role` and gap ordering.
- `board.controller.ts` — Thin HTTP handlers returning standardized envelopes.
- `board.routes.ts` — Protected Express routes mounted at `/api/v1/boards`.
- `board.test.ts` — Integration tests covering auth, validation, isolation, CRUD, and 400/404 cases.

## Flow
```text
/api/v1/boards -> authenticate -> validate -> controller -> board.service -> board.access -> BoardModel
```
