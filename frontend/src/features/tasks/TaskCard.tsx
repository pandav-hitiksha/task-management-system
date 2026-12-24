import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, Clock, Flag, Hash, MoreHorizontal } from 'lucide-react';
import {
  TASK_PRIORITY_LABEL,
  TASK_STATUS_LABEL,
  TaskPriority,
  TaskStatus,
} from '../../constants/enums';
import { cn } from '../../lib/cn';
import { formatDuration } from '../timeTracking/time.helpers';
import { AssigneeStack } from './AssigneeStack';
import { StatusIcon, getShortTaskCode } from './TaskIndicators';
import { formatDueDate, isTaskDueToday, isTaskOverdue } from './task.helpers';
import type { TaskDto } from './task.types';

interface TaskCardProps {
  task: TaskDto;
  canEdit: boolean;
  canMove?: boolean;
  canChangeStatus?: boolean;
  ownerName?: string;
  onClick: (task: TaskDto) => void;
  onToggleDone: (task: TaskDto) => void;
  isOverlay?: boolean;
  showStatus?: boolean;
}

const PRIORITY_STYLE: Record<
  TaskPriority,
  { text: string; icon: string; tabBg: string; tabFill: string }
> = {
  [TaskPriority.LOW]: {
    text: 'text-emerald-700 dark:text-emerald-300',
    icon: 'text-emerald-500 dark:text-emerald-400',
    tabBg: 'bg-[#ECFDF5] dark:bg-[#132925]',
    tabFill: 'fill-[#ECFDF5] dark:fill-[#132925]',
  },
  [TaskPriority.MEDIUM]: {
    text: 'text-amber-700 dark:text-amber-300',
    icon: 'text-amber-500 dark:text-amber-400',
    tabBg: 'bg-[#FFFBEB] dark:bg-[#2A2313]',
    tabFill: 'fill-[#FFFBEB] dark:fill-[#2A2313]',
  },
  [TaskPriority.HIGH]: {
    text: 'text-orange-700 dark:text-orange-300',
    icon: 'text-orange-500 dark:text-orange-400',
    tabBg: 'bg-[#FFF7ED] dark:bg-[#2B1D14]',
    tabFill: 'fill-[#FFF7ED] dark:fill-[#2B1D14]',
  },
  [TaskPriority.URGENT]: {
    text: 'text-rose-700 dark:text-rose-300',
    icon: 'text-rose-500 dark:text-rose-400',
    tabBg: 'bg-[#FFF1F2] dark:bg-[#2B161B]',
    tabFill: 'fill-[#FFF1F2] dark:fill-[#2B161B]',
  },
};

export function TaskCard({
  task,
  canEdit,
  canMove = canEdit,
  onClick,
  isOverlay = false,
}: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { type: 'task', task },
    disabled: !canMove || isOverlay,
  });

  const style = isOverlay
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
      };

  const isDone = task.status === TaskStatus.DONE;
  const overdue = isTaskOverdue(task);
  const dueToday = isTaskDueToday(task);
  const pStyle = PRIORITY_STYLE[task.priority];
  const taskAssignees =
    task.assignees && task.assignees.length > 0
      ? task.assignees
      : task.assignee
        ? [task.assignee]
        : [];

  const borderTone = isOverlay
    ? 'border-[var(--brand)]'
    : 'border-[var(--border-default)] group-hover:border-[var(--brand)]';

  const strokeTone = isOverlay
    ? 'stroke-[var(--brand)]'
    : 'stroke-[var(--border-default)] group-hover:stroke-[var(--brand)]';

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(canMove && !isOverlay ? attributes : {})}
      {...(canMove && !isOverlay ? listeners : {})}
      onClick={() => onClick(task)}
      className={cn(
        'group select-none transition-transform duration-150',
        canMove && !isOverlay && 'cursor-grab active:cursor-grabbing hover:-translate-y-0.5',
        !canMove && 'cursor-pointer',
        isDragging && 'opacity-30',
        isOverlay && 'rotate-[1.2deg] cursor-grabbing drop-shadow-2xl',
      )}
    >
      {/* Seamless notched folder-tab header row */}
      <div className="flex items-end justify-between">
        <div className="flex items-end">
          {/* Pastel raised priority tab (no right border — connects directly into S-curve!) */}
          <div
            className={cn(
              'relative z-10 -mb-[1px] inline-flex h-[28px] items-center gap-1.5 rounded-tl-[15px] border-t border-l',
              'pl-3 pr-2 transition-colors',
              pStyle.tabBg,
              borderTone,
            )}
          >
            <Flag className={cn('h-3 w-3 shrink-0', pStyle.icon)} />
            <span
              className={cn(
                'text-[9.5px] font-bold uppercase tracking-[0.06em] whitespace-nowrap leading-none',
                pStyle.text,
              )}
            >
              {TASK_PRIORITY_LABEL[task.priority]} Priority
            </span>
          </div>

          {/* Smooth continuous S-curve transition from tab top down to card shoulder */}
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            aria-hidden="true"
            className="relative z-10 -ml-[1px] -mb-[1px] shrink-0 overflow-visible"
          >
            <path
              d="M0 0.5 C9 0.5, 11 27.5, 28 27.5 L0 27.5 Z"
              className={cn('transition-colors', pStyle.tabFill)}
            />
            <path
              d="M0 0.5 C9 0.5, 11 27.5, 28 27.5"
              fill="none"
              strokeWidth="1"
              className={cn('transition-colors', strokeTone)}
            />
          </svg>
        </div>

        {/* Quiet menu button on empty right shoulder */}
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onClick(task);
          }}
          aria-label="Open task options"
          className="mb-1 mr-1 rounded-md p-1 text-[var(--text-muted)]/75 hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Main crisp white card body */}
      <div
        className={cn(
          'rounded-b-[16px] rounded-tr-[16px] border bg-[var(--bg-surface)] px-4 pt-3 pb-3',
          'shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] group-hover:shadow-[0_12px_28px_-14px_rgba(15,118,110,0.28)] transition-all',
          borderTone,
        )}
      >
        <h4
          className={cn(
            'text-[14px] font-semibold leading-snug tracking-[-0.015em]',
            isDone ? 'text-[var(--text-secondary)]' : 'text-[var(--text-primary)]',
          )}
        >
          {task.title}
        </h4>

        {/* Multi-Assignee avatar stack + full due date */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11.5px]">
          <AssigneeStack assignees={taskAssignees} className="min-w-0 flex-1" />

          {task.dueDate && (
            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1 text-[11px] font-medium tabular-nums whitespace-nowrap',
                overdue
                  ? 'text-rose-600 dark:text-rose-400'
                  : dueToday
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-[var(--text-muted)]',
              )}
            >
              <Calendar className="h-3 w-3 opacity-75" />
              {formatDueDate(task.dueDate)}
            </span>
          )}
        </div>

        {/* Clean airy description */}
        <p className="mt-2.5 line-clamp-2 text-[11.5px] leading-relaxed text-[var(--text-muted)] min-h-[2rem]">
          {task.description || 'Click to add task notes or details.'}
        </p>

        {/* Bottom hairline footer with short ID, creator hint & static status pill */}
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-default)]/60 pt-2.5 text-[10.5px]">
          <div className="flex items-center gap-1.5 min-w-0 text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-0.5 font-mono shrink-0">
              <Hash className="h-3 w-3 opacity-70" />
              {getShortTaskCode(task.id).replace('CAD-', '')}
            </span>
            {task.createdByUser && (
              <span
                title={`Created by ${task.createdByUser.name}`}
                className="truncate text-[10px] text-[var(--text-muted)]/90"
              >
                • by {task.createdByUser.name.split(/\s+/)[0]}
              </span>
            )}
            {(task.hasActiveTimer || (task.totalTimeSeconds ?? 0) > 0) && (
              <span
                title={task.hasActiveTimer ? 'Timer running' : 'Total time logged'}
                className={cn(
                  'inline-flex items-center gap-0.5 rounded px-1 py-0 font-mono text-[10px] shrink-0 tabular-nums',
                  task.hasActiveTimer
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
                )}
              >
                <Clock className={cn('h-2.5 w-2.5', task.hasActiveTimer && 'animate-pulse')} />
                {task.hasActiveTimer ? 'Live' : formatDuration(task.totalTimeSeconds ?? 0)}
              </span>
            )}
          </div>

          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-medium',
              isDone
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                : overdue
                  ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                  : 'border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]',
            )}
          >
            <StatusIcon status={task.status} className="h-3 w-3" />
            {overdue && !isDone ? 'Overdue' : TASK_STATUS_LABEL[task.status]}
          </span>
        </div>
      </div>
    </div>
  );
}
