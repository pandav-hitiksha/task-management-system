import { useQuery } from '@tanstack/react-query';
import { Clock, Download, Square } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/feedback';
import { AppShell } from '../../components/layout/AppShell';
import { Avatar, Button, Card, Skeleton } from '../../components/ui';
import { ReportDateFilter } from '../reports/ReportDateFilter';
import { getPresetDateRange } from '../reports/useReports';
import { formatDuration } from '../timeTracking/time.helpers';
import { useStopAnyTimer } from '../timeTracking/useTimeTracking';
import { listTimesheetApi, type TimesheetRowDto } from './workspace.api';

function exportTimesheetCsv(rows: TimesheetRowDto[], from: string, to: string) {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    'Task,Board,Member,Note,Started At,Status,Duration (Seconds),Duration',
    ...rows.map((r) =>
      [
        r.taskTitle,
        r.boardName,
        r.user?.name ?? 'Member',
        r.note,
        r.startedAt,
        r.isRunning ? 'Running' : 'Completed',
        r.durationSeconds,
        formatDuration(r.durationSeconds),
      ]
        .map(esc)
        .join(','),
    ),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cadence-timesheet-${from}-to-${to}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function TimeLogsPage() {
  const [range, setRange] = useState<{
    from: string;
    to: string;
    preset: number | 'custom';
  }>(() => ({ ...getPresetDateRange(30), preset: 30 }));

  const stopAny = useStopAnyTimer();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['timesheet', range.from, range.to],
    queryFn: () => listTimesheetApi({ from: range.from, to: range.to, limit: 150 }),
  });

  const entries = data?.entries ?? [];
  const totalSeconds = data?.totalSeconds ?? 0;

  return (
    <AppShell title="Time Logs">
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Time Logs &amp; Timesheet
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Review all work sessions across your boards and export CSV reports.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            disabled={entries.length === 0}
            onClick={() => exportTimesheetCsv(entries, range.from, range.to)}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>

        <Card className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-text)]">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Total in selected range</p>
              <p className="text-lg font-bold text-[var(--text-primary)] font-mono tabular-nums">
                {formatDuration(totalSeconds)}
              </p>
            </div>
          </div>

          <ReportDateFilter
            from={range.from}
            to={range.to}
            activePreset={range.preset}
            onChange={setRange}
          />
        </Card>

        {isLoading ? (
          <Skeleton className="h-56 w-full rounded-2xl" />
        ) : entries.length === 0 ? (
          <EmptyState
            icon={<Clock className="h-5 w-5" />}
            title="No time logs in this range"
            description="Start a timer on any task to begin tracking your sessions here."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-subtle)]/70 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-2.5">Task</th>
                    <th className="px-4 py-2.5">Board</th>
                    <th className="px-4 py-2.5">Member</th>
                    <th className="px-4 py-2.5">Note</th>
                    <th className="px-4 py-2.5">Started</th>
                    <th className="px-4 py-2.5 text-right">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)]">
                  {entries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                        {entry.taskTitle}
                      </td>
                      <td className="px-4 py-2.5">
                        <Link
                          to={`/boards/${entry.boardId}`}
                          className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--brand-text)]"
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: entry.boardColor }}
                          />
                          {entry.boardName}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <Avatar
                            name={entry.user?.name ?? 'User'}
                            src={entry.user?.avatarUrl}
                            size="xs"
                          />
                          <span className="text-[var(--text-secondary)]">
                            {entry.user?.name ?? 'Member'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-muted)] max-w-[200px] truncate">
                        {entry.note || '—'}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                        {new Intl.DateTimeFormat('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        }).format(new Date(entry.startedAt))}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        {entry.isRunning ? (
                          <button
                            type="button"
                            onClick={() => {
                              stopAny.mutate(entry.taskId, {
                                onSuccess: () => void refetch(),
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 cursor-pointer dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                          >
                            <Square className="h-2.5 w-2.5 fill-current" />
                            Stop
                          </button>
                        ) : (
                          <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                            {formatDuration(entry.durationSeconds)}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
