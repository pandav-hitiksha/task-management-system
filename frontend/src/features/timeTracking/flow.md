# Time Tracking Feature (`frontend/src/features/timeTracking`)

## Purpose
Live task Start/Stop timer, session history, card time badges, and time-based analytics charts.

## Files
- `time.types.ts` — `TimeEntryDto`, `TaskTimeSummaryDto`, and `TimeReportDto` types.
- `time.helpers.ts` — `formatDuration()` and `formatClock()` formatting helpers.
- `time.api.ts` — Axios calls for task timers, time entries, and `GET /reports/time`.
- `useTimeTracking.ts` — TanStack Query hooks invalidating task cards and time reports on changes.
- `ActiveTimersBar.tsx` — Live top-header timer pill & popover listing all simultaneously running timers with quick Stop and board jump.
- `TaskTimerPanel.tsx` — Live ticking timer widget inside `TaskFormModal` with optional note and session log.
- `TimeReportSection.tsx` — KPI strip, Daily Time Logged chart, Time by Employee chart, and Top Tasks table embedded in `ReportsView`.

## Flow
```text
TaskFormModal -> TaskTimerPanel -> /tasks/:taskId/timer/* -> Socket.IO -> TimeReportSection & TaskCard
```
