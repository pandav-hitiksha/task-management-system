import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  Layers,
  UserX,
} from 'lucide-react';
import { EmptyState } from '../../components/feedback';
import { Avatar, Button, Card, Skeleton } from '../../components/ui';
import { TASK_PRIORITY_LABEL, TASK_STATUS_LABEL } from '../../constants/enums';
import {
  AssigneeWorkloadChart,
  BoardBreakdownChart,
  PriorityBarChart,
  StatusDonutChart,
  TrendAreaChart,
} from './ReportCharts';
import { ReportDateFilter } from './ReportDateFilter';
import { TimeReportSection } from '../timeTracking/TimeReportSection';
import type { AnalyticsReportDto } from './report.types';

interface ReportsViewProps {
  report: AnalyticsReportDto | undefined;
  isLoading: boolean;
  isError: boolean;
  from: string;
  to: string;
  activePreset: number | 'custom';
  onDateChange: (next: { from: string; to: string; preset: number | 'custom' }) => void;
  showBoardBreakdown?: boolean;
  canExport?: boolean;
}

function escapeCsv(value: string | number): string {
  const str = String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function downloadReportCsv(report: AnalyticsReportDto) {
  const lines: string[] = [
    'Section,Label,Total,Completed,In Progress,In Review,Todo,Overdue,Completion Rate %',
    [
      'Summary',
      report.scope.boardName ?? 'All Boards',
      report.summary.totalTasks,
      report.summary.completedTasks,
      report.summary.inProgressTasks,
      report.summary.inReviewTasks,
      report.summary.todoTasks,
      report.summary.overdueTasks,
      report.summary.completionRate,
    ]
      .map(escapeCsv)
      .join(','),
  ];

  for (const s of report.byStatus) {
    lines.push(['Status', TASK_STATUS_LABEL[s.status], s.count].map(escapeCsv).join(','));
  }
  for (const p of report.byPriority) {
    lines.push(['Priority', TASK_PRIORITY_LABEL[p.priority], p.count].map(escapeCsv).join(','));
  }
  for (const row of report.byAssignee) {
    lines.push(
      [
        'Assignee',
        row.name,
        row.total,
        row.completed,
        row.inProgress,
        row.inReview,
        row.todo,
        row.overdue,
        row.completionRate,
      ]
        .map(escapeCsv)
        .join(','),
    );
  }

  const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const scopeSlug = (report.scope.boardName ?? 'workspace').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.href = url;
  a.download = `cadence-report-${scopeSlug}-${report.range.from}-to-${report.range.to}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// Single reusable analytics view shared by Overall (/reports) and Per-Board (/boards/:id/reports).
export function ReportsView({
  report,
  isLoading,
  isError,
  from,
  to,
  activePreset,
  onDateChange,
  showBoardBreakdown = true,
  canExport = true,
}: ReportsViewProps) {
  const kpis = report
    ? [
        {
          label: 'Total Tasks',
          value: report.summary.totalTasks,
          sub: `${report.range.days} day window`,
          icon: Layers,
          iconWrap: 'bg-[var(--brand-soft)] text-[var(--brand-text)]',
        },
        {
          label: 'Completed',
          value: report.summary.completedTasks,
          sub: `${report.summary.completionRate}% completion rate`,
          icon: CheckCircle2,
          iconWrap: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
        },
        {
          label: 'In Progress',
          value: report.summary.inProgressTasks,
          sub: `${report.summary.inReviewTasks} in review`,
          icon: Clock,
          iconWrap: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
        },
        {
          label: 'Overdue',
          value: report.summary.overdueTasks,
          sub: 'Past due & incomplete',
          icon: AlertTriangle,
          iconWrap: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
        },
        {
          label: 'Unassigned',
          value: report.summary.unassignedTasks,
          sub: 'Needs an owner',
          icon: UserX,
          iconWrap: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
        },
      ]
    : [];

  return (
    <div className="space-y-5">
      {/* Clean date range bar without filler text */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:px-4">
        <ReportDateFilter
          from={from}
          to={to}
          activePreset={activePreset}
          onChange={onDateChange}
        />
        {canExport && report && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => downloadReportCsv(report)}
            className="h-9 rounded-lg shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        )}
      </Card>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[1, 2, 3, 4, 5].map((i) => (
              <Card key={i} className="p-4 space-y-2">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-7 w-12" />
              </Card>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Skeleton className="h-[300px] lg:col-span-2 rounded-2xl" />
            <Skeleton className="h-[300px] rounded-2xl" />
          </div>
        </div>
      ) : isError || !report ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="Could not load analytics report"
          description="Check your date range and try again."
        />
      ) : (
        <>
          {/* KPI strip */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <Card key={kpi.label} className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--text-muted)]">{kpi.label}</span>
                    <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${kpi.iconWrap}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                  </div>
                  <div>
                    <p className="text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                      {kpi.value}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">{kpi.sub}</p>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Primary charts row: Linear/Area Trend + Round Donut */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <TrendAreaChart data={report.dailyTrend} />
            </div>
            <StatusDonutChart
              data={report.byStatus}
              completionRate={report.summary.completionRate}
            />
          </div>

          {/* Secondary charts row: Priority + Employee Workload */}
          <div className="grid gap-4 lg:grid-cols-2">
            <PriorityBarChart data={report.byPriority} />
            <AssigneeWorkloadChart data={report.byAssignee} />
          </div>

          {/* Overall board comparison chart */}
          {showBoardBreakdown && report.byBoard.length > 0 && (
            <BoardBreakdownChart data={report.byBoard} />
          )}

          {/* Detailed Employee Workload Table */}
          <Card className="overflow-hidden">
            <div className="border-b border-[var(--border-default)] px-5 py-3.5">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Employee Workload Details
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Task counts and completion rates per assignee in this date range
              </p>
            </div>
            {report.byAssignee.length === 0 ? (
              <p className="p-6 text-center text-xs text-[var(--text-muted)]">
                No tasks found in the selected date range.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-subtle)]/70 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <tr>
                      <th className="px-5 py-2.5">Assignee</th>
                      <th className="px-4 py-2.5 text-right">Total</th>
                      <th className="px-4 py-2.5 text-right">Todo</th>
                      <th className="px-4 py-2.5 text-right">In Progress</th>
                      <th className="px-4 py-2.5 text-right">Done</th>
                      <th className="px-4 py-2.5 text-right">Overdue</th>
                      <th className="px-5 py-2.5 w-44">Completion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-default)]">
                    {report.byAssignee.map((row) => (
                      <tr
                        key={row.userId ?? 'unassigned'}
                        className="hover:bg-[var(--bg-subtle)]/40 transition-colors"
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={row.name} src={row.avatarUrl} size="sm" />
                            <div>
                              <p className="font-medium text-[var(--text-primary)]">{row.name}</p>
                              {row.email && (
                                <p className="text-[11px] text-[var(--text-muted)]">{row.email}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-[var(--text-primary)] tabular-nums">
                          {row.total}
                        </td>
                        <td className="px-4 py-3 text-right text-[var(--text-secondary)] tabular-nums">
                          {row.todo}
                        </td>
                        <td className="px-4 py-3 text-right text-amber-600 dark:text-amber-400 tabular-nums font-medium">
                          {row.inProgress}
                        </td>
                        <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400 tabular-nums font-medium">
                          {row.completed}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-medium">
                          <span className={row.overdue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--text-muted)]'}>
                            {row.overdue}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 flex-1 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[var(--brand)] transition-all duration-500"
                                style={{ width: `${row.completionRate}%` }}
                              />
                            </div>
                            <span className="w-8 text-right text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
                              {row.completionRate}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Time Tracking Reports (Daily hours, Employee time, Top tasks) */}
          <TimeReportSection
            boardId={report.scope.boardId ?? undefined}
            from={from}
            to={to}
          />
        </>
      )}
    </div>
  );
}
