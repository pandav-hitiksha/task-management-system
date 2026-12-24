# Reports Module (`backend/src/modules/reports`)

## Purpose
Indexed date-range analytics powering both overall workspace reports and per-board reports.

## Files
- `report.schema.ts` — Zod query validator (`boardId?`, `from?`, `to?` in `YYYY-MM-DD`).
- `report.service.ts` — Bounded `$facet` aggregation unwinding `assigneeIds` so multi-assignee workload credits every assigned teammate accurately.
- `report.controller.ts` — HTTP handler returning `{ report }`.
- `report.routes.ts` — Protected route mounted at `/api/v1/reports/analytics`.
- `report.test.ts` — Integration tests verifying date-range bounds, workload math, scoping, and isolation.

## Flow
```text
GET /api/v1/reports/analytics?boardId=&from=&to= -> authenticate -> validate -> indexed $match + $facet -> JSON
```
