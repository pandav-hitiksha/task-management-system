import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../../components/ui';
import {
  TASK_PRIORITY_LABEL,
  TASK_STATUS_LABEL,
  TaskPriority,
  TaskStatus,
} from '../../constants/enums';
import type {
  AssigneeWorkloadRow,
  BoardBreakdownRow,
  DailyTrendPoint,
  PriorityBreakdownPoint,
  StatusBreakdownPoint,
} from './report.types';

const STATUS_COLORS: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: '#94A3B8',
  [TaskStatus.IN_PROGRESS]: '#F59E0B',
  [TaskStatus.IN_REVIEW]: '#0EA5E9',
  [TaskStatus.DONE]: '#0F766E',
};

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  [TaskPriority.LOW]: '#10B981',
  [TaskPriority.MEDIUM]: '#F59E0B',
  [TaskPriority.HIGH]: '#F97316',
  [TaskPriority.URGENT]: '#E11D48',
};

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
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(d);
}

export function TrendAreaChart({ data }: { data: DailyTrendPoint[] }) {
  const chartData = data.map((p) => ({
    ...p,
    label: shortDate(p.date),
  }));

  return (
    <Card className="p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Task Velocity Trend
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Tasks created vs completed per day
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#0F766E]" /> Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> Created
          </span>
        </div>
      </div>

      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="reportTealGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#14B8A6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="reportAmberGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Area
              type="monotone"
              dataKey="created"
              name="Created"
              stroke="#F59E0B"
              strokeWidth={2}
              fill="url(#reportAmberGrad)"
            />
            <Area
              type="monotone"
              dataKey="completed"
              name="Completed"
              stroke="#0F766E"
              strokeWidth={2.5}
              fill="url(#reportTealGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function StatusDonutChart({
  data,
  completionRate,
}: {
  data: StatusBreakdownPoint[];
  completionRate: number;
}) {
  const chartData = data.map((row) => ({
    name: TASK_STATUS_LABEL[row.status],
    value: row.count,
    color: STATUS_COLORS[row.status],
  }));
  const hasAny = chartData.some((d) => d.value > 0);

  return (
    <Card className="p-5 flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Status Distribution</h3>
        <p className="text-xs text-[var(--text-muted)]">Share of tasks by current stage</p>
      </div>

      <div className="relative h-[200px] w-full">
        {hasAny ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={82}
                paddingAngle={3}
                stroke="none"
              >
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
            No tasks in selected range
          </div>
        )}
        {hasAny && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-[var(--text-primary)] tabular-nums leading-none">
              {completionRate}%
            </span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Completed
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 pt-1">
        {chartData.map((item) => (
          <div key={item.name} className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.name}
            </span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function PriorityBarChart({ data }: { data: PriorityBreakdownPoint[] }) {
  const chartData = data.map((row) => ({
    name: TASK_PRIORITY_LABEL[row.priority],
    count: row.count,
    color: PRIORITY_COLORS[row.priority],
  }));

  return (
    <Card className="p-5 flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Priority Breakdown</h3>
        <p className="text-xs text-[var(--text-muted)]">Task volume by urgency level</p>
      </div>

      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'var(--bg-subtle)' }} />
            <Bar dataKey="count" name="Tasks" radius={[8, 8, 0, 0]} maxBarSize={48}>
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function AssigneeWorkloadChart({ data }: { data: AssigneeWorkloadRow[] }) {
  const chartData = data.slice(0, 8).map((row) => ({
    name: row.name.split(/\s+/)[0] || row.name,
    fullName: row.name,
    Done: row.completed,
    'In Review': row.inReview,
    'In Progress': row.inProgress,
    Todo: row.todo,
  }));

  const legendItems = [
    { label: 'Done', color: '#0F766E' },
    { label: 'In Review', color: '#0EA5E9' },
    { label: 'In Progress', color: '#F59E0B' },
    { label: 'Todo', color: '#94A3B8' },
  ];

  return (
    <Card className="p-5 flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Employee Workload
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Task distribution per teammate across stages
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-[10.5px] text-[var(--text-muted)]">
          {legendItems.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.label}
            </span>
          ))}
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center text-xs text-[var(--text-muted)]">
          No tasks in selected range
        </div>
      ) : (
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: 'var(--bg-subtle)' }}
                labelFormatter={(_label, payload) =>
                  (payload?.[0]?.payload as { fullName?: string } | undefined)?.fullName ??
                  String(_label)
                }
              />
              <Bar dataKey="Done" stackId="a" fill="#0F766E" maxBarSize={42} />
              <Bar dataKey="In Review" stackId="a" fill="#0EA5E9" maxBarSize={42} />
              <Bar dataKey="In Progress" stackId="a" fill="#F59E0B" maxBarSize={42} />
              <Bar
                dataKey="Todo"
                stackId="a"
                fill="#94A3B8"
                radius={[6, 6, 0, 0]}
                maxBarSize={42}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export function BoardBreakdownChart({ data }: { data: BoardBreakdownRow[] }) {
  return (
    <Card className="p-5 flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Board Comparison</h3>
          <p className="text-xs text-[var(--text-muted)]">
            Compare total, completed, and overdue volume side-by-side
          </p>
        </div>
        <div className="flex items-center gap-3 text-[10.5px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#94A3B8]" /> Total
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#0F766E]" /> Completed
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#E11D48]" /> Overdue
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center text-xs text-[var(--text-muted)]">
          No board activity in selected range
        </div>
      ) : (
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'var(--bg-subtle)' }} />
              <Bar dataKey="total" name="Total" fill="#94A3B8" radius={[6, 6, 0, 0]} maxBarSize={24} />
              <Bar dataKey="completed" name="Completed" fill="#0F766E" radius={[6, 6, 0, 0]} maxBarSize={24} />
              <Bar dataKey="overdue" name="Overdue" fill="#E11D48" radius={[6, 6, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
