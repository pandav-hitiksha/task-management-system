# Workspace Feature (`frontend/src/features/workspace`)

## Purpose
Cross-board navigation & productivity modules filling out the workspace sidebar (`My Tasks`, `Calendar`, `Time Logs`, `Activity`, `Team`, and `Ctrl+K` quick search).

## Files
- `workspace.api.ts` — Axios calls to `/workspace/team`, `/workspace/activity`, and `/time-entries`.
- `MyTasksPage.tsx` — Personal tasks grouped by urgency (`Overdue`, `Due Today`, `Upcoming`, `No Due Date`, `Completed`) with inline status dropdown and quick timer toggle.
- `CalendarPage.tsx` — Monthly deadline calendar with priority dots, Today jump, and task editing.
- `TimeLogsPage.tsx` — Filterable timesheet across boards with total duration, live Stop buttons, and CSV export.
- `ActivityPage.tsx` — Chronological workspace audit feed linking back to boards.
- `TeamPage.tsx` — Collaborator cards showing boards, active/completed/overdue counts, and logged hours.
- `CommandPalette.tsx` — `Ctrl+K` / `Cmd+K` instant switcher for pages, boards, and tasks.

## Flow
```text
Sidebar / Ctrl+K -> lazy workspace page -> existing task/board APIs or /workspace/* & /time-entries
```
