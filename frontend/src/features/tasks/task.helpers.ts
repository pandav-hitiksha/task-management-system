import type { BadgeVariant } from '../../components/ui';
import { TaskPriority, TaskStatus } from '../../constants/enums';
import type { TaskDto } from './task.types';

export const PRIORITY_BADGE_VARIANT: Record<TaskPriority, BadgeVariant> = {
  [TaskPriority.LOW]: 'neutral',
  [TaskPriority.MEDIUM]: 'info',
  [TaskPriority.HIGH]: 'warning',
  [TaskPriority.URGENT]: 'danger',
};

export const STATUS_BADGE_VARIANT: Record<TaskStatus, BadgeVariant> = {
  [TaskStatus.TODO]: 'neutral',
  [TaskStatus.IN_PROGRESS]: 'info',
  [TaskStatus.IN_REVIEW]: 'warning',
  [TaskStatus.DONE]: 'success',
};

export function toDateInputValue(iso: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

export function isTaskOverdue(task: Pick<TaskDto, 'dueDate' | 'status'>): boolean {
  if (!task.dueDate || task.status === TaskStatus.DONE) return false;
  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return new Date(task.dueDate).getTime() < startOfToday.getTime();
}

export function isTaskDueToday(task: Pick<TaskDto, 'dueDate' | 'status'>): boolean {
  if (!task.dueDate || task.status === TaskStatus.DONE) return false;
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const end = start.getTime() + 24 * 60 * 60 * 1000 - 1;
  const dueMs = new Date(task.dueDate).getTime();
  return dueMs >= start.getTime() && dueMs <= end;
}

export function formatDueDate(iso: string | null): string {
  if (!iso) return '';
  const due = new Date(iso);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(due);
}
