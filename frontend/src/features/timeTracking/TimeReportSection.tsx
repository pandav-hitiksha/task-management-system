import { Clock, Flame, Timer, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../../components/ui';
import { formatDuration } from './time.helpers';
import { useTimeReport } from './useTimeTracking';

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--bg-surface)',
  border: '1px solid var(--border-default)',
  borderRadius: '10px',
  fontSize: '12px',
  color: 'var(--text-primary)',
  boxShadow: 'var(--shadow-popover)',
};

function shortDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

interface TimeReportSectionProps {
  boardId?: string;
  from: string;
  to: string;
}

export function TimeReportSection({ boardId, from, to }: TimeReportSectionProps) {
  const { data: report } = useTimeReport({ boardId, from, to });

  if (!report) return null;

  const dailyData = report.byDay.map((d) => ({
    label: shortDate(d.date),
    hours: d.hours,
    seconds: d.seconds,
  }));

  const userData = report.byUser.slice(0, 8).map((u) => ({
    name: u.name.split(/\s+/)[0] || u.name,
    fullName: u.name,
    hours: Number((u.seconds / 3600).toFixed(2)),
    seconds: u.seconds,
  }));

  const kpis = [
    {
      label: 'Total Time Logged',
      value: formatDuration(report.summary.totalSeconds),
      icon: Clock,
      tint: 'bg-[var(--brand-soft)] text-[var(--brand-text)]',
    },
    {
      label: 'Work Sessions',
      value: report.summary.totalEntries,
      icon: Timer,
      tint: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    },
    {
      label: 'Active Timers',
      value: report.summary.activeTimers,
      icon: Flame,
      tint: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    },
    {
      label: 'Avg Time / Task',
      value: formatDuration(report.summary.avgSecondsPerTask),
      icon: Users,
      tint: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    },
  ];

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center gap-2">
        <Clock className="h-4 w-4 text-[var(--brand-text)]" />
        <h2 className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
          Time Tracking Reports
        </h2>
      </div>

      {/* Time KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">{kpi.label}</p>
                <p className="mt-1 text-xl font-bold text-[var(--text-primary)] tabular-nums">
                  {kpi.value}
                </p>
              </div>
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${kpi.tint}`}>
                <Icon className="h-4 w-4" />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Charts row: Daily Logged Hours + Time by Employee */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Daily Time Logged
            </h3>
            <p className="text-xs text-[var(--text-muted)]">Hours tracked per day</p>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(_value, _name, item) => [
                    formatDuration((item?.payload as { seconds?: number })?.seconds ?? 0),
                    'Logged',
                  ]}
                />
                <Bar dataKey="hours" fill="#0F766E" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Time by Employee
            </h3>
            <p className="text-xs text-[var(--text-muted)]">Total tracked hours per member</p>
          </div>
          {userData.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-xs text-[var(--text-muted)]">
              No time sessions recorded in this date range yet.
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={userData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelFormatter={(_label, payload) =>
                      (payload?.[0]?.payload as { fullName?: string } | undefined)?.fullName ??
                      String(_label)
                    }
                    formatter={(_value, _name, item) => [
                      formatDuration((item?.payload as { seconds?: number })?.seconds ?? 0),
                      'Time Spent',
                    ]}
                  />
                  <Bar dataKey="hours" fill="#14B8A6" radius={[6, 6, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Top Tasks by Time Spent table */}
      {report.byTask.length > 0 && (
        <Card className="overflow-hidden">
          <div className="border-b border-[var(--border-default)] px-5 py-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Top Tasks by Time Spent
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-subtle)]/70 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-2.5">Task</th>
                  <th className="px-4 py-2.5">Board</th>
                  <th className="px-4 py-2.5 text-right">Sessions</th>
                  <th className="px-5 py-2.5 text-right">Total Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {report.byTask.map((row) => (
                  <tr key={row.taskId} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                    <td className="px-5 py-2.5 font-medium text-[var(--text-primary)]">
                      {row.title}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--text-muted)]">{row.boardName}</td>
                    <td className="px-4 py-2.5 text-right text-[var(--text-secondary)] tabular-nums">
                      {row.entries}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono font-semibold text-[var(--brand-text)] tabular-nums">
                      {formatDuration(row.seconds)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
