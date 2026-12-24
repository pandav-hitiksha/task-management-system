# Dashboard Feature (`frontend/src/features/dashboard`)

## Purpose
Unified executive home combining Boards overview, date-scoped Analytics/Reports, and cross-board drag-and-drop Kanban in one clean page (`/`).

## Files
- `DashboardPage.tsx` — Primary `/` route with greeting hero, `Overview | Boards Kanban` switcher, searchable boards grid, full embedded `ReportsView`, lazy-fetched cross-board `KanbanWorkspace`, and board/task creation modals.
- `DashboardSummaryStrip.tsx` — Compact KPI strip primitive (total, completed, overdue, completion rate).

## Flow
```text
/ -> DashboardPage -> (Overview: Boards grid + ReportsView) | (Boards Kanban: lazy useTasks + KanbanWorkspace)
```
