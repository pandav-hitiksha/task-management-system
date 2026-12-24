import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Play,
  Square,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '../../components/feedback';
import { AppShell } from '../../components/layout/AppShell';
import { Card, InlineDropdown, Skeleton } from '../../components/ui';
import {
  TASK_STATUS_LABEL,
  TASK_STATUS_VALUES,
  TaskStatus,
} from '../../constants/enums';
import { cn } from '../../lib/cn';
import { useAuth } from '../auth/AuthContext';
import { useBoards } from '../boards/useBoards';
import { PriorityPill, StatusIcon } from '../tasks/TaskIndicators';
import { TaskFormModal } from '../tasks/TaskFormModal';
import { formatDueDate, isTaskDueToday, isTaskOverdue } from '../tasks/task.helpers';
import type { TaskFormValues } from '../tasks/task.schema';
import type { TaskDto } from '../tasks/task.types';
import { useDeleteTask, useTasks, useUpdateTask } from '../tasks/useTasks';
import { formatDuration } from '../timeTracking/time.helpers';
import {
  useActiveTimers,
  useStartTimer,
  useStopAnyTimer,
} from '../timeTracking/useTimeTracking';

const STATUS_MENU_OPTIONS = TASK_STATUS_VALUES.map((status) => ({
  value: status,
  label: TASK_STATUS_LABEL[status],
  icon: <StatusIcon status={status} className="h-3.5 w-3.5" />,
}));

function QuickTimerButton({
  taskId,
  isRunning,
}: {
  taskId: string;
  isRunning: boolean;
}) {
  const startTimer = useStartTimer(taskId);
  const stopAny = useStopAnyTimer();

  return (
    <button
      type="button"
      title={isRunning ? 'Stop timer' : 'Start timer'}
      onClick={(e) => {
        e.stopPropagation();
        if (isRunning) stopAny.mutate(taskId);
        else startTimer.mutate('');
      }}
      className={cn(
        'inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors cursor-pointer shrink-0',
        isRunning
          ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
          : 'border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:border-[var(--brand)] hover:text-[var(--brand-text)]',
      )}
    >
      {isRunning ? (
        <Square className="h-3 w-3 fill-current" />
      ) : (
        <Play className="h-3 w-3 fill-current" />
      )}
    </button>
  );
}

export function MyTasksPage() {
  const { user } = useAuth();
  const { data: boards = [] } = useBoards();
  const { data: tasks = [], isLoading } = useTasks(
    { assigneeId: user?.id },
    Boolean(user?.id),
  );
  const { data: activeTimers = [] } = useActiveTimers(true);
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [editingTask, setEditingTask] = useState<TaskDto | null>(null);

  const runningTaskIds = useMemo(
    () => new Set(activeTimers.map((t) => t.taskId)),
    [activeTimers],
  );
  const boardMap = useMemo(
    () => new Map(boards.map((b) => [b.id, b])),
    [boards],
  );

  const groups = useMemo(() => {
    const overdue: TaskDto[] = [];
    const today: TaskDto[] = [];
    const upcoming: TaskDto[] = [];
    const noDate: TaskDto[] = [];
    const done: TaskDto[] = [];

    for (const task of tasks) {
      if (task.status === TaskStatus.DONE) {
        done.push(task);
      } else if (isTaskOverdue(task)) {
        overdue.push(task);
      } else if (isTaskDueToday(task)) {
        today.push(task);
      } else if (task.dueDate) {
        upcoming.push(task);
      } else {
        noDate.push(task);
      }
    }

    return [
      { id: 'overdue', label: 'Overdue', accent: 'border-l-rose-500', items: overdue },
      { id: 'today', label: 'Due Today', accent: 'border-l-amber-500', items: today },
      { id: 'upcoming', label: 'Upcoming', accent: 'border-l-sky-500', items: upcoming },
      { id: 'nodate', label: 'No Due Date', accent: 'border-l-slate-400', items: noDate },
      { id: 'done', label: 'Completed', accent: 'border-l-emerald-500', items: done },
    ].filter((g) => g.items.length > 0);
  }, [tasks]);

  const handleTaskSubmit = async (values: TaskFormValues) => {
    if (!editingTask) return;
    await updateTask.mutateAsync({
      taskId: editingTask.id,
      payload: {
        title: values.title,
        description: values.description,
        priority: values.priority,
        status: values.status,
        dueDate: values.dueDate ? values.dueDate : null,
        assigneeIds: values.assigneeIds ?? [],
      },
    });
  };

  return (
    <AppShell title="My Tasks">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            My Tasks
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Every task assigned to you across all boards, organized by urgency.
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-5 w-5" />}
            title="No tasks assigned to you yet"
            description="Assign yourself to any task on a board to track it here."
          />
        ) : (
          <div className="space-y-3">
            {groups.map((group) => (
              <Card key={group.id} className="overflow-visible">
                <div
                  className={cn(
                    'flex items-center justify-between rounded-t-xl border-l-4 bg-[var(--bg-subtle)]/70 px-3.5 py-2',
                    group.accent,
                  )}
                >
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {group.label}
                  </span>
                  <span className="rounded bg-[var(--bg-surface)] border border-[var(--border-default)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] tabular-nums">
                    {group.items.length}
                  </span>
                </div>

                <div className="divide-y divide-[var(--border-default)]/80">
                  {group.items.map((task) => {
                    const board = boardMap.get(task.boardId);
                    const isRunning = runningTaskIds.has(task.id);
                    return (
                      <div
                        key={task.id}
                        className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2 hover:bg-[var(--bg-subtle)]/40 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => setEditingTask(task)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                        >
                          {board && (
                            <span
                              title={board.name}
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: board.color }}
                            />
                          )}
                          <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                            {task.title}
                          </span>
                          {board && (
                            <span className="hidden md:inline shrink-0 rounded bg-[var(--bg-canvas)] border border-[var(--border-default)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                              {board.name}
                            </span>
                          )}
                        </button>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="hidden sm:flex w-[64px] items-center justify-end shrink-0">
                            {(task.totalTimeSeconds ?? 0) > 0 && (
                              <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                                <Clock className="h-3 w-3" />
                                {formatDuration(task.totalTimeSeconds ?? 0)}
                              </span>
                            )}
                          </div>

                          {task.status !== TaskStatus.DONE && (
                            <QuickTimerButton taskId={task.id} isRunning={isRunning} />
                          )}

                          <div className="flex w-[112px] items-center justify-center shrink-0">
                            <InlineDropdown<TaskStatus>
                              ariaLabel={`Change status for ${task.title}`}
                              value={task.status}
                              options={STATUS_MENU_OPTIONS}
                              align="right"
                              onSelect={(status) =>
                                status !== task.status &&
                                updateTask.mutate({ taskId: task.id, payload: { status } })
                              }
                              trigger={
                                <span className="inline-flex w-[108px] items-center justify-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)] whitespace-nowrap">
                                  <StatusIcon status={task.status} className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{TASK_STATUS_LABEL[task.status]}</span>
                                  <ChevronDown className="h-2.5 w-2.5 shrink-0 opacity-60" />
                                </span>
                              }
                            />
                          </div>

                          <div className="flex w-[84px] items-center justify-center shrink-0">
                            <PriorityPill priority={task.priority} compact />
                          </div>

                          <div className="hidden sm:flex w-[106px] items-center justify-end shrink-0">
                            {task.dueDate ? (
                              <span
                                className={cn(
                                  'inline-flex w-full items-center justify-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium tabular-nums whitespace-nowrap',
                                  isTaskOverdue(task)
                                    ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                                    : 'border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-muted)]',
                                )}
                              >
                                <Calendar className="h-2.5 w-2.5 shrink-0" />
                                {formatDueDate(task.dueDate)}
                              </span>
                            ) : (
                              <span className="text-[10.5px] text-[var(--text-muted)]/60 pr-2">—</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <TaskFormModal
        open={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        onSubmit={handleTaskSubmit}
        onDelete={async (task) => {
          await deleteTask.mutateAsync(task.id);
          setEditingTask(null);
        }}
        boards={boards}
        assignees={
          user
            ? [{ id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl }]
            : []
        }
        initialTask={editingTask}
        loading={updateTask.isPending}
      />
    </AppShell>
  );
}
