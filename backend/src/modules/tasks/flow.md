# Tasks Module (`backend/src/modules/tasks`)

## Purpose
Task CRUD, search & priority/status/due-date filtering, gap-based ordering, and dual-board move enforcement.

## Files
- `task.ordering.ts` — Gap-based float positioning (`1024, 2048...`) and automatic rebalance helper.
- `task.schema.ts` — Zod validation using numeric `TaskPriority`, `TaskStatus`, and `DueDateFilter`.
- `task.service.ts` — Multi-assignee task queries, escaped-regex title search, CRUD with granular permission checks (`CREATE_TASK`, `EDIT_TASK`, `CHANGE_STATUS`, `ASSIGN_TASKS`, `DELETE_TASK`, `BULK_UPDATE_TASKS`, `MOVE_TASK`).
- `task.controller.ts` — Thin Express handlers returning standardized responses.
- `task.routes.ts` — Protected routes mounted at `/api/v1/tasks` (incl. `PATCH /bulk` and nested `/boards/:boardId/tasks`).
- `task.test.ts` — Real MongoDB integration tests covering tasks, filters, reorder/move, cascade delete, isolation, and dashboard KPIs.

## Flow
```text
/api/v1/tasks -> authenticate -> validate -> controller -> task.service -> requireBoardRole -> TaskModel
```
