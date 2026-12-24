import {
  CheckCircle2,
  CircleDashed,
  CircleDot,
  Clock,
  Flag,
} from 'lucide-react';
import {
  TASK_PRIORITY_LABEL,
  TaskPriority,
  TaskStatus,
} from '../../constants/enums';
import { cn } from '../../lib/cn';

const PRIORITY_STYLES: Record<TaskPriority, { wrap: string; icon: string }> = {
  [TaskPriority.LOW]: {
    wrap: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    icon: 'text-emerald-600 dark:text-emerald-400',
  },
  [TaskPriority.MEDIUM]: {
    wrap: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    icon: 'text-amber-500 dark:text-amber-400',
  },
  [TaskPriority.HIGH]: {
    wrap: 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
    icon: 'text-orange-500 dark:text-orange-400',
  },
  [TaskPriority.URGENT]: {
    wrap: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    icon: 'text-rose-500 dark:text-rose-400',
  },
};

export function PriorityPill({
  priority,
  compact = false,
  className,
}: {
  priority: TaskPriority;
  compact?: boolean;
  className?: string;
}) {
  const style = PRIORITY_STYLES[priority];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold uppercase tracking-wide whitespace-nowrap',
        compact ? 'text-[10px]' : 'text-[10px]',
        style.wrap,
        className,
      )}
    >
      <Flag className={cn('h-2.5 w-2.5 shrink-0', style.icon)} />
      {compact ? TASK_PRIORITY_LABEL[priority] : `${TASK_PRIORITY_LABEL[priority]} Priority`}
    </span>
  );
}

export function StatusIcon({
  status,
  className,
}: {
  status: TaskStatus;
  className?: string;
}) {
  switch (status) {
    case TaskStatus.DONE:
      return (
        <CheckCircle2
          className={cn('h-4 w-4 shrink-0 text-[#0F766E] dark:text-[#2DD4BF]', className)}
        />
      );
    case TaskStatus.IN_PROGRESS:
      return (
        <Clock
          className={cn('h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400', className)}
        />
      );
    case TaskStatus.IN_REVIEW:
      return (
        <CircleDot
          className={cn('h-4 w-4 shrink-0 text-sky-500 dark:text-sky-400', className)}
        />
      );
    default:
      return (
        <CircleDashed
          className={cn('h-4 w-4 shrink-0 text-[var(--text-muted)]', className)}
        />
      );
  }
}

export function getShortTaskCode(taskId: string): string {
  return `CAD-${taskId.slice(-4).toUpperCase()}`;
}
