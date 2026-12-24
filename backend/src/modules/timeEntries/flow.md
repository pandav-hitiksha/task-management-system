# Time Entries Module (`backend/src/modules/timeEntries`)

## Purpose
Task-level Start/Stop timers, time session history, and date-scoped time-based analytics reports.

## Files
- `timeEntry.schema.ts` — Zod validation for timer notes, `:entryId`, and report date ranges.
- `timeEntry.service.ts` — Auto-stopping single-active-timer logic, duration calculation, task-level batch stats (`getTaskTimeStatsMap`), delete ownership, and bounded `$facet` time report aggregation.
- `timeEntry.controller.ts` — Express handlers returning standardized API envelopes.
- `timeEntry.routes.ts` — `DELETE /api/v1/time-entries/:entryId` (start/stop/list mounted under `/tasks/:taskId`, report mounted under `/reports/time`).
- `timeEntry.test.ts` — Integration tests for start, auto-stop, stop, ownership `403`, time reports, and cascade delete.

## Flow
```text
POST /tasks/:taskId/timer/start|stop -> TimeEntryModel + Socket.IO (time_entry:updated) -> GET /reports/time
```
