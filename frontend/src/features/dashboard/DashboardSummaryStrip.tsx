import { AlertTriangle, CheckCircle2, Layers } from 'lucide-react';
import { Card, Skeleton } from '../../components/ui';
import {
  TASK_PRIORITY_LABEL,
  TASK_PRIORITY_VALUES,
} from '../../constants/enums';
import type { DashboardSummary } from '../tasks/task.types';

interface DashboardSummaryStripProps {
  summary: DashboardSummary | undefined;
  loading: boolean;
}

export function DashboardSummaryStrip({ summary, loading }: DashboardSummaryStripProps) {
  if (loading || !summary) {
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="p-4 space-y-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-16" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {/* Total Tasks */}
      <Card className="p-4 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--text-muted)]">Total Tasks</span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand-text)]">
            <Layers className="h-4 w-4" />
          </div>
        </div>
        <div>
          <p className="text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
            {summary.totalTasks}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
            {TASK_PRIORITY_VALUES.map((p) => (
              <span key={p}>
                {TASK_PRIORITY_LABEL[p]}: <strong className="text-[var(--text-secondary)]">{summary.byPriority[p]}</strong>
              </span>
            ))}
          </div>
        </div>
      </Card>

      {/* Completed Tasks */}
      <Card className="p-4 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--text-muted)]">Completed Tasks</span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
              {summary.completedTasks}
            </p>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {summary.completionRate}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--brand)] transition-all duration-500"
              style={{ width: `${summary.completionRate}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Overdue Tasks */}
      <Card className="p-4 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--text-muted)]">Overdue Tasks</span>
          <div
            className={
              summary.overdueTasks > 0
                ? 'flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300'
                : 'flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-muted)]'
            }
          >
            <AlertTriangle className="h-4 w-4" />
          </div>
        </div>
        <div>
          <p
            className={
              summary.overdueTasks > 0
                ? 'text-2xl font-bold tracking-tight tabular-nums text-rose-600 dark:text-rose-400'
                : 'text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]'
            }
          >
            {summary.overdueTasks}
          </p>
          <p className="mt-1.5 text-[11px] text-[var(--text-muted)] tabular-nums">
            {summary.dueTodayTasks} due today &middot; {summary.inProgressTasks} in progress
          </p>
        </div>
      </Card>
    </div>
  );
}
