import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { Button, Card } from '../../components/ui';
import { TaskPriority, TaskStatus } from '../../constants/enums';
import { cn } from '../../lib/cn';
import { useAuth } from '../auth/AuthContext';
import { useBoards } from '../boards/useBoards';
import { TaskFormModal } from '../tasks/TaskFormModal';
import type { TaskFormValues } from '../tasks/task.schema';
import type { TaskDto } from '../tasks/task.types';
import { useCreateTask, useDeleteTask, useTasks, useUpdateTask } from '../tasks/useTasks';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const PRIORITY_DOT: Record<TaskPriority, string> = {
  [TaskPriority.LOW]: 'bg-emerald-500',
  [TaskPriority.MEDIUM]: 'bg-amber-500',
  [TaskPriority.HIGH]: 'bg-orange-500',
  [TaskPriority.URGENT]: 'bg-rose-500',
};

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function CalendarPage() {
  const { user } = useAuth();
  const { data: boards = [] } = useBoards();
  const { data: tasks = [] } = useTasks();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskDto | null>(null);

  const todayKey = toDateKey(new Date());

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TaskDto[]>();
    for (const task of tasks) {
      if (!task.dueDate) continue;
      const key = task.dueDate.slice(0, 10);
      const list = map.get(key) ?? [];
      list.push(task);
      map.set(key, list);
    }
    return map;
  }, [tasks]);

  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

    return Array.from({ length: totalCells }, (_, idx) => {
      const date = new Date(year, month, idx - firstWeekday + 1);
      return {
        date,
        key: toDateKey(date),
        inMonth: date.getMonth() === month,
      };
    });
  }, [cursor]);

  const monthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(cursor);

  const handleSubmit = async (values: TaskFormValues) => {
    const payload = {
      title: values.title,
      description: values.description,
      priority: values.priority,
      status: values.status,
      dueDate: values.dueDate ? values.dueDate : null,
      assigneeIds: values.assigneeIds ?? [],
    };
    if (editingTask) {
      await updateTask.mutateAsync({ taskId: editingTask.id, payload });
    } else {
      await createTask.mutateAsync({ boardId: values.boardId, payload });
    }
  };

  return (
    <AppShell title="Calendar">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Calendar
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Visual schedule of task deadlines across all your boards.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() =>
                  setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))
                }
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[140px] text-center text-xs font-bold text-[var(--text-primary)]">
                {monthLabel}
              </span>
              <button
                type="button"
                aria-label="Next month"
                onClick={() =>
                  setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))
                }
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <Button
              variant="secondary"
              size="sm"
              className="h-9 rounded-xl"
              onClick={() => {
                const now = new Date();
                setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
              }}
            >
              Today
            </Button>

            {boards.length > 0 && (
              <Button
                size="sm"
                className="h-9 rounded-xl"
                onClick={() => {
                  setEditingTask(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                New Task
              </Button>
            )}
          </div>
        </div>

        <Card className="overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[var(--border-default)] bg-[var(--bg-subtle)]/70">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="px-2.5 py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-[var(--border-default)]/80">
            {cells.map((cell) => {
              const dayTasks = tasksByDate.get(cell.key) ?? [];
              const isToday = cell.key === todayKey;

              return (
                <div
                  key={cell.key}
                  className={cn(
                    'min-h-[112px] p-1.5 transition-colors',
                    !cell.inMonth && 'bg-[var(--bg-canvas)]/55 opacity-60',
                  )}
                >
                  <div className="mb-1 flex items-center justify-between px-1">
                    <span
                      className={cn(
                        'inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums',
                        isToday
                          ? 'bg-[var(--brand)] text-white'
                          : 'text-[var(--text-secondary)]',
                      )}
                    >
                      {cell.date.getDate()}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {dayTasks.slice(0, 3).map((task) => {
                      const isDone = task.status === TaskStatus.DONE;
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => {
                            setEditingTask(task);
                            setModalOpen(true);
                          }}
                          className={cn(
                            'flex w-full items-center gap-1.5 rounded-md border px-1.5 py-1 text-left text-[10.5px] font-medium transition-colors cursor-pointer',
                            isDone
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--brand)]',
                          )}
                        >
                          <span
                            className={cn(
                              'h-1.5 w-1.5 shrink-0 rounded-full',
                              PRIORITY_DOT[task.priority],
                            )}
                          />
                          <span className="truncate">{task.title}</span>
                        </button>
                      );
                    })}
                    {dayTasks.length > 3 && (
                      <p className="px-1 text-[10px] font-medium text-[var(--text-muted)]">
                        +{dayTasks.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <TaskFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        onDelete={async (task) => {
          await deleteTask.mutateAsync(task.id);
          setModalOpen(false);
        }}
        boards={boards}
        assignees={
          user
            ? [{ id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl }]
            : []
        }
        initialTask={editingTask}
        loading={createTask.isPending || updateTask.isPending}
      />
    </AppShell>
  );
}
