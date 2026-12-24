# Workspace Module (`backend/src/modules/workspace`)

## Purpose
Read-only cross-board workspace endpoints powering the Team Directory and Activity Feed without modifying existing write flows.

## Files
- `workspace.schema.ts` — Zod query validator for `/activity`.
- `workspace.service.ts` — Aggregates collaborators across accessible boards (`getWorkspaceTeam`) and merges recent task, comment, timer, and membership records (`getWorkspaceActivity`).
- `workspace.controller.ts` — Express handlers returning standardized API envelopes.
- `workspace.routes.ts` — Authenticated routes mounted at `/api/v1/workspace`.
- `workspace.test.ts` — Integration tests for auth gating, cross-board scoping, team stats, activity feed, and timesheet isolation.

## Flow
```text
GET /api/v1/workspace/team|activity -> authenticate -> listAccessibleBoardIds -> MongoDB read-only aggregations
```
