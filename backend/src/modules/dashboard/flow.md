# Dashboard Module (`backend/src/modules/dashboard`)

## Purpose
Computes live workspace KPI metrics (`totalTasks`, `completedTasks`, `overdueTasks`, `dueTodayTasks`, priority/status breakdown) across all boards accessible to the current user.

## Files
- `dashboard.service.ts` — Single MongoDB `$facet` aggregation scoped to accessible board IDs.
- `dashboard.controller.ts` — HTTP handler returning `{ summary }`.
- `dashboard.routes.ts` — Protected route mounted at `/api/v1/dashboard/summary`.

## Flow
```text
GET /api/v1/dashboard/summary -> authenticate -> getDashboardSummary -> TaskModel.aggregate -> JSON
```
