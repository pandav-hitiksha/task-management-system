# Reports Feature (`frontend/src/features/reports`)

## Purpose
Reusable date-scoped analytics module serving both Overall Workspace (`/reports`) and Single Board (`/boards/:boardId/reports`) views.

## Files
- `report.types.ts` — DTO types for summary, daily trend, status/priority distributions, assignee workload, and board comparison.
- `report.api.ts` — Axios call to `GET /api/v1/reports/analytics`.
- `useReports.ts` — TanStack Query hook and preset date range helper (`7d`/`30d`/`90d`).
- `ReportDateFilter.tsx` — Quick preset pills and custom `DatePicker` range filter.
- `ReportCharts.tsx` — Recharts visualizations (`TrendAreaChart`, `StatusDonutChart`, `PriorityBarChart`, `AssigneeWorkloadChart`, `BoardBreakdownChart`).
- `ReportsView.tsx` — Shared reusable report layout, `EXPORT_REPORTS`-gated CSV download, and multi-assignee workload table.
- `ReportsPage.tsx` — Route page supporting optional `:boardId` scope switcher.

## Flow
```text
/reports or /boards/:boardId/reports -> ReportsPage -> useAnalyticsReport -> ReportsView -> Recharts
```
