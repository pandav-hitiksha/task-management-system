# Tasks Feature (`frontend/src/features/tasks`)

## Purpose
Task CRUD, search/filter bar, drag-and-drop Kanban columns, and task helpers using numeric enums.

## Files
- `task.types.ts` — `TaskDto`, `TaskFilters`, `MoveTaskInput`, and `DashboardSummary` types.
- `task.schema.ts` — Zod validation schema for the task form modal.
- `task.helpers.ts` — Overdue/due-today checks, UTC-safe date formatting, and badge variant maps.
- `task.api.ts` — Axios calls for tasks, cross-board moves, and dashboard summary.
- `useTasks.ts` — TanStack Query hooks invalidating tasks, summary, and board counts cleanly.
- `TaskIndicators.tsx` — Shared `PriorityPill` (flag badge), Linear-style `StatusIcon`, and `getShortTaskCode()`.
- `AssigneeStack.tsx` — Overlapping avatar pile with `+N` overflow badge and full-name hover tooltip for multi-assignee tasks.
- `MultiAssigneePicker.tsx` — Searchable multi-select dropdown with chips and checkboxes for assigning multiple teammates.
- `TaskCard.tsx` — Scopeboard-style notched folder-tab draggable card displaying `AssigneeStack` and granular status/move gating.
- `TaskFiltersBar.tsx` — Title search + custom `InlineDropdown` priority, due date, and status filters.
- `TaskFormModal.tsx` — Create/edit/read-only task modal using custom `DatePicker`, `defaultStatus`, and delete trigger.
- `TaskGroupedList.tsx` — Separated status-group cards with custom inline Status/Priority dropdowns, Select All checkboxes, and sticky Bulk Action Bar.
- `KanbanBoardColumn.tsx` — Droppable board column showing lock state on read-only boards.
- `KanbanWorkspace.tsx` — `@dnd-kit` context handling reorder & cross-board drag with `DragOverlay`.
- `StatusKanbanBoard.tsx` — Scopeboard-style draggable status-column Kanban view with `+` quick-add per column.

## Flow
```text
BoardsPage / BoardDetailPage -> useTasks / useMoveTask -> task.api -> /api/v1/tasks -> cache invalidation
```
