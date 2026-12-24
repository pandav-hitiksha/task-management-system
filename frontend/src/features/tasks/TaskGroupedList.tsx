import {
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Flag,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button, InlineDropdown } from '../../components/ui';
import {
  TASK_PRIORITY_LABEL,
  TASK_PRIORITY_VALUES,
  TASK_STATUS_LABEL,
  TASK_STATUS_VALUES,
  TaskPriority,
  TaskStatus,
} from '../../constants/enums';
import { cn } from '../../lib/cn';
import { AssigneeStack } from './AssigneeStack';
import { PriorityPill, StatusIcon, getShortTaskCode } from './TaskIndicators';
import { formatDueDate, isTaskDueToday, isTaskOverdue } from './task.helpers';
import type { TaskDto } from './task.types';

interface TaskGroupedListProps {
  tasks: TaskDto[];
  canEdit: boolean;
  canCreate?: boolean;
  canDelete?: boolean;
  canChangeStatus?: boolean;
  canBulkUpdate?: boolean;
  onAddTask: (status: TaskStatus) => void;
  onEditTask: (task: TaskDto) => void;
  onDeleteTask: (task: TaskDto) => void;
  onQuickUpdate: (
    taskId: string,
    payload: { status?: TaskStatus; priority?: TaskPriority },
  ) => void;
  onBulkUpdate: (
    taskIds: string[],
    payload: { status?: TaskStatus; priority?: TaskPriority },
  ) => Promise<void>;
}

const STATUS_MENU_OPTIONS = TASK_STATUS_VALUES.map((status) => ({
  value: status,
  label: TASK_STATUS_LABEL[status],
  icon: <StatusIcon status={status} className="h-3.5 w-3.5" />,
}));

const PRIORITY_MENU_OPTIONS = TASK_PRIORITY_VALUES.map((priority) => ({
  value: priority,
  label: TASK_PRIORITY_LABEL[priority],
  icon: (
    <Flag
      className={cn(
        'h-3.5 w-3.5',
        priority === TaskPriority.URGENT && 'text-rose-500',
        priority === TaskPriority.HIGH && 'text-orange-500',
        priority === TaskPriority.MEDIUM && 'text-amber-500',
        priority === TaskPriority.LOW && 'text-emerald-500',
      )}
    />
  ),
}));

const GROUP_HEADER_ACCENT: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: 'border-l-slate-400 dark:border-l-slate-500',
  [TaskStatus.IN_PROGRESS]: 'border-l-amber-500',
  [TaskStatus.IN_REVIEW]: 'border-l-sky-500',
  [TaskStatus.DONE]: 'border-l-[#0F766E] dark:border-l-[#2DD4BF]',
};

// Modern status-grouped list view with custom inline dropdowns & bulk status/priority updates.
export function TaskGroupedList({
  tasks,
  canEdit,
  canCreate = canEdit,
  canDelete = canEdit,
  canChangeStatus = canEdit,
  canBulkUpdate = canEdit,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onQuickUpdate,
  onBulkUpdate,
}: TaskGroupedListProps) {
  const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkBusy, setIsBulkBusy] = useState(false);

  const visibleTaskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);
  const activeSelectedIds = useMemo(
    () => [...selectedIds].filter((id) => visibleTaskIds.has(id)),
    [selectedIds, visibleTaskIds],
  );

  const toggleGroupCollapse = (status: TaskStatus) => {
    setCollapsed((prev) => ({ ...prev, [status]: !prev[status] }));
  };

  const toggleTaskSelect = (taskId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  const toggleGroupSelectAll = (groupTasks: TaskDto[]) => {
    const ids = groupTasks.map((t) => t.id);
    const allSelected = ids.length > 0 && ids.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        ids.forEach((id) => next.delete(id));
      } else {
        ids.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleBulk = async (payload: { status?: TaskStatus; priority?: TaskPriority }) => {
    if (activeSelectedIds.length === 0) return;
    setIsBulkBusy(true);
    try {
      await onBulkUpdate(activeSelectedIds, payload);
      setSelectedIds(new Set());
    } finally {
      setIsBulkBusy(false);
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Compact bulk action bar when 1+ tasks are selected */}
      {canBulkUpdate && activeSelectedIds.length > 0 && (
        <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--brand)]/40 bg-[var(--bg-surface)] px-3 py-2 shadow-[var(--shadow-popover)]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-2.5 text-xs font-semibold text-[var(--brand-text)] tabular-nums">
              <CheckSquare className="h-3.5 w-3.5" />
              {activeSelectedIds.length} selected
            </span>
            <span className="hidden sm:inline text-xs text-[var(--text-muted)]">
              Update all selected tasks at once
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <InlineDropdown<TaskStatus>
              ariaLabel="Bulk change status"
              disabled={isBulkBusy}
              options={STATUS_MENU_OPTIONS}
              onSelect={(status) => void handleBulk({ status })}
              align="right"
              trigger={
                <span className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--brand)] px-3 text-xs font-semibold text-white hover:bg-[var(--brand-hover)] transition-colors">
                  Change status
                  <ChevronDown className="h-3.5 w-3.5" />
                </span>
              }
            />

            <InlineDropdown<TaskPriority>
              ariaLabel="Bulk change priority"
              disabled={isBulkBusy}
              options={PRIORITY_MENU_OPTIONS}
              onSelect={(priority) => void handleBulk({ priority })}
              align="right"
              trigger={
                <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors">
                  Set priority
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </span>
              }
            />

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedIds(new Set())}
              disabled={isBulkBusy}
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Separated elevated status group cards */}
      {TASK_STATUS_VALUES.map((status) => {
        const groupTasks = tasks.filter((t) => t.status === status);
        const isCollapsed = Boolean(collapsed[status]);
        const allGroupSelected =
          groupTasks.length > 0 && groupTasks.every((t) => selectedIds.has(t.id));

        return (
          <section
            key={status}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]"
          >
            {/* Compact group header */}
            <div
              className={cn(
                'flex items-center justify-between gap-2 rounded-t-xl border-l-4 bg-[var(--bg-subtle)]/70 px-3 py-1.5',
                isCollapsed && 'rounded-b-xl',
                GROUP_HEADER_ACCENT[status],
              )}
            >
              <div className="flex items-center gap-2">
                {canBulkUpdate && groupTasks.length > 0 && (
                  <input
                    type="checkbox"
                    aria-label={`Select all ${TASK_STATUS_LABEL[status]} tasks`}
                    checked={allGroupSelected}
                    onChange={() => toggleGroupSelectAll(groupTasks)}
                    className="h-3.5 w-3.5 rounded border-[var(--border-hover)] accent-[var(--brand)] cursor-pointer"
                  />
                )}
                <button
                  type="button"
                  onClick={() => toggleGroupCollapse(status)}
                  className="flex items-center gap-1.5 text-left cursor-pointer"
                >
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  )}
                  <StatusIcon status={status} className="h-3.5 w-3.5" />
                  <span className="text-xs font-bold tracking-tight text-[var(--text-primary)]">
                    {TASK_STATUS_LABEL[status]}
                  </span>
                  <span className="inline-flex min-w-[20px] items-center justify-center rounded bg-[var(--bg-surface)] border border-[var(--border-default)] px-1 py-0 text-[10px] font-semibold text-[var(--text-secondary)] tabular-nums">
                    {groupTasks.length}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {canBulkUpdate && groupTasks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleGroupSelectAll(groupTasks)}
                    className="hidden sm:inline-flex text-[10.5px] font-medium text-[var(--text-muted)] hover:text-[var(--brand-text)] cursor-pointer"
                  >
                    {allGroupSelected ? 'Unselect all' : 'Select all'}
                  </button>
                )}
                {canCreate && (
                  <button
                    type="button"
                    onClick={() => onAddTask(status)}
                    aria-label={`Add task to ${TASK_STATUS_LABEL[status]}`}
                    className="flex h-6 w-6 items-center justify-center rounded-md border border-dashed border-[var(--border-hover)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--brand)] hover:text-[var(--brand-text)] transition-colors cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Compact single-line task rows */}
            {!isCollapsed && (
              <div className="divide-y divide-[var(--border-default)]/80">
                {groupTasks.length === 0 ? (
                  <div className="flex items-center justify-between px-3.5 py-2 text-[11px] text-[var(--text-muted)]">
                    <span>No tasks in {TASK_STATUS_LABEL[status].toLowerCase()}.</span>
                    {canCreate && (
                      <button
                        type="button"
                        onClick={() => onAddTask(status)}
                        className="font-medium text-[var(--brand-text)] hover:underline cursor-pointer"
                      >
                        + Add task
                      </button>
                    )}
                  </div>
                ) : (
                  groupTasks.map((task) => {
                    const isDone = task.status === TaskStatus.DONE;
                    const overdue = isTaskOverdue(task);
                    const dueToday = isTaskDueToday(task);
                    const isSelected = selectedIds.has(task.id);

                    return (
                      <div
                        key={task.id}
                        className={cn(
                          'group flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 transition-colors',
                          isSelected
                            ? 'bg-[var(--brand-soft)]/70'
                            : 'hover:bg-[var(--bg-subtle)]/45',
                        )}
                      >
                        {/* Left: checkbox + short code + single-line title */}
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          {canBulkUpdate && (
                            <input
                              type="checkbox"
                              aria-label={`Select ${task.title}`}
                              checked={isSelected}
                              onChange={() => toggleTaskSelect(task.id)}
                              className="h-3.5 w-3.5 shrink-0 rounded border-[var(--border-hover)] accent-[var(--brand)] cursor-pointer"
                            />
                          )}

                          <span className="hidden md:inline font-mono text-[10px] text-[var(--text-muted)] w-[58px] shrink-0">
                            {getShortTaskCode(task.id)}
                          </span>

                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            className="min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <p
                              className={cn(
                                'truncate text-[12.5px] font-medium',
                                isDone
                                  ? 'text-[var(--text-secondary)]'
                                  : 'text-[var(--text-primary)] group-hover:text-[var(--brand-text)] transition-colors',
                              )}
                            >
                              {task.title}
                            </p>
                          </button>
                        </div>

                        {/* Right: fixed-width columns so every row aligns vertically */}
                        <div className="flex shrink-0 items-center gap-2">
                          <div className="hidden lg:flex w-[72px] items-center justify-end shrink-0">
                            <AssigneeStack
                              assignees={
                                task.assignees && task.assignees.length > 0
                                  ? task.assignees
                                  : task.assignee
                                    ? [task.assignee]
                                    : []
                              }
                              showNames={false}
                              maxVisible={3}
                            />
                          </div>

                          <div className="flex w-[112px] items-center justify-center shrink-0">
                            <InlineDropdown<TaskStatus>
                              ariaLabel={`Change status for ${task.title}`}
                              value={task.status}
                              options={STATUS_MENU_OPTIONS}
                              disabled={!canChangeStatus}
                              align="right"
                              onSelect={(nextStatus) => {
                                if (nextStatus !== task.status) {
                                  onQuickUpdate(task.id, { status: nextStatus });
                                }
                              }}
                              trigger={
                                <span className="inline-flex w-[108px] items-center justify-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)] hover:border-[var(--brand)] transition-colors whitespace-nowrap">
                                  <StatusIcon status={task.status} className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{TASK_STATUS_LABEL[task.status]}</span>
                                  {canChangeStatus && <ChevronDown className="h-2.5 w-2.5 shrink-0 opacity-60" />}
                                </span>
                              }
                            />
                          </div>

                          <div className="flex w-[88px] items-center justify-center shrink-0">
                            <InlineDropdown<TaskPriority>
                              ariaLabel={`Change priority for ${task.title}`}
                              value={task.priority}
                              options={PRIORITY_MENU_OPTIONS}
                              disabled={!canEdit}
                              align="right"
                              onSelect={(nextPriority) => {
                                if (nextPriority !== task.priority) {
                                  onQuickUpdate(task.id, { priority: nextPriority });
                                }
                              }}
                              trigger={
                                <span className="inline-flex items-center justify-center">
                                  <PriorityPill priority={task.priority} compact />
                                </span>
                              }
                            />
                          </div>

                          <div className="hidden sm:flex w-[106px] items-center justify-end shrink-0">
                            {task.dueDate ? (
                              <button
                                type="button"
                                onClick={() => onEditTask(task)}
                                className={cn(
                                  'inline-flex w-full items-center justify-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium tabular-nums cursor-pointer whitespace-nowrap',
                                  overdue
                                    ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                                    : dueToday
                                      ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                                      : 'border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:border-[var(--border-hover)]',
                                )}
                              >
                                <Calendar className="h-2.5 w-2.5 shrink-0" />
                                {formatDueDate(task.dueDate)}
                              </button>
                            ) : (
                              <span className="text-[10.5px] text-[var(--text-muted)]/60 pr-2">—</span>
                            )}
                          </div>

                          {canDelete && (
                            <div className="flex w-7 items-center justify-end shrink-0">
                              <button
                                type="button"
                                aria-label={`Delete ${task.title}`}
                                onClick={() => onDeleteTask(task)}
                                className="rounded-md p-1 text-[var(--text-muted)] opacity-60 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] transition-all cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
