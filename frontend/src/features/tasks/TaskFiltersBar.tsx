import { Calendar, ChevronDown, Flag, Search, UserCircle2, Users, X } from 'lucide-react';
import { Avatar, Button, InlineDropdown, Input } from '../../components/ui';
import {
  DUE_DATE_FILTER_LABEL,
  DUE_DATE_FILTER_OPTIONS,
  DueDateFilter,
  TASK_PRIORITY_LABEL,
  TASK_PRIORITY_VALUES,
  TASK_STATUS_LABEL,
  TASK_STATUS_VALUES,
  type TaskPriority,
  type TaskStatus,
} from '../../constants/enums';
import { cn } from '../../lib/cn';
import { StatusIcon } from './TaskIndicators';
import type { TaskAssigneeSummary, TaskFilters } from './task.types';

interface TaskFiltersBarProps {
  filters: TaskFilters;
  onChange: (next: TaskFilters) => void;
  showStatus?: boolean;
  assignees?: TaskAssigneeSummary[];
}

const PRIORITY_FILTER_OPTIONS = [
  { value: 0 as const, label: 'All priorities' },
  ...TASK_PRIORITY_VALUES.map((value) => ({
    value,
    label: TASK_PRIORITY_LABEL[value],
    icon: <Flag className="h-3.5 w-3.5 text-[var(--text-muted)]" />,
  })),
];

const STATUS_FILTER_OPTIONS = [
  { value: 0 as const, label: 'All statuses' },
  ...TASK_STATUS_VALUES.map((value) => ({
    value,
    label: TASK_STATUS_LABEL[value],
    icon: <StatusIcon status={value} className="h-3.5 w-3.5" />,
  })),
];

const DUE_OPTIONS = DUE_DATE_FILTER_OPTIONS.map((opt) => ({
  value: opt.value,
  label: opt.label,
  icon: <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />,
}));

function FilterTrigger({
  active,
  label,
  icon,
}: {
  active: boolean;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap',
        active
          ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)]'
          : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]',
      )}
    >
      {icon}
      <span>{label}</span>
      <ChevronDown className="h-3.5 w-3.5 opacity-60" />
    </span>
  );
}

export function TaskFiltersBar({
  filters,
  onChange,
  showStatus = true,
  assignees = [],
}: TaskFiltersBarProps) {
  const hasActiveFilter = Boolean(
    filters.search?.trim() ||
      filters.priority ||
      filters.status ||
      filters.assigneeId ||
      (filters.dueDate !== undefined && filters.dueDate !== DueDateFilter.ALL),
  );

  const assigneeOptions = [
    { value: '', label: 'All assignees', icon: <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" /> },
    { value: 'unassigned', label: 'Unassigned', icon: <UserCircle2 className="h-3.5 w-3.5 text-[var(--text-muted)]" /> },
    ...assignees.map((u) => ({
      value: u.id,
      label: u.name,
      icon: <Avatar name={u.name} src={u.avatarUrl} size="xs" className="h-4 w-4 text-[8px]" />,
    })),
  ];

  const selectedAssigneeLabel =
    filters.assigneeId === 'unassigned'
      ? 'Unassigned'
      : assignees.find((u) => u.id === filters.assigneeId)?.name ?? 'Assignee';

  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="w-full sm:w-64">
        <Input
          placeholder="Search tasks by title..."
          value={filters.search ?? ''}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          leftIcon={<Search className="h-4 w-4" />}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <InlineDropdown<number>
          ariaLabel="Filter by priority"
          value={filters.priority ?? 0}
          options={PRIORITY_FILTER_OPTIONS}
          onSelect={(val) =>
            onChange({
              ...filters,
              priority: val === 0 ? undefined : (val as TaskPriority),
            })
          }
          trigger={
            <FilterTrigger
              active={Boolean(filters.priority)}
              icon={<Flag className="h-3.5 w-3.5 opacity-75" />}
              label={
                filters.priority
                  ? TASK_PRIORITY_LABEL[filters.priority]
                  : 'Priority'
              }
            />
          }
        />

        <InlineDropdown<DueDateFilter>
          ariaLabel="Filter by due date"
          value={filters.dueDate ?? DueDateFilter.ALL}
          options={DUE_OPTIONS}
          onSelect={(val) => onChange({ ...filters, dueDate: val })}
          trigger={
            <FilterTrigger
              active={filters.dueDate !== undefined && filters.dueDate !== DueDateFilter.ALL}
              icon={<Calendar className="h-3.5 w-3.5 opacity-75" />}
              label={
                filters.dueDate !== undefined && filters.dueDate !== DueDateFilter.ALL
                  ? DUE_DATE_FILTER_LABEL[filters.dueDate]
                  : 'Due date'
              }
            />
          }
        />

        {showStatus && (
          <InlineDropdown<number>
            ariaLabel="Filter by status"
            value={filters.status ?? 0}
            options={STATUS_FILTER_OPTIONS}
            onSelect={(val) =>
              onChange({
                ...filters,
                status: val === 0 ? undefined : (val as TaskStatus),
              })
            }
            trigger={
              <FilterTrigger
                active={Boolean(filters.status)}
                icon={
                  filters.status ? (
                    <StatusIcon status={filters.status} className="h-3.5 w-3.5" />
                  ) : undefined
                }
                label={
                  filters.status ? TASK_STATUS_LABEL[filters.status] : 'Status'
                }
              />
            }
          />
        )}

        <InlineDropdown<string>
          ariaLabel="Filter by assignee"
          value={filters.assigneeId ?? ''}
          options={assigneeOptions}
          menuWidthClass="min-w-[190px]"
          onSelect={(val) =>
            onChange({
              ...filters,
              assigneeId: val || undefined,
            })
          }
          trigger={
            <FilterTrigger
              active={Boolean(filters.assigneeId)}
              icon={<Users className="h-3.5 w-3.5 opacity-75" />}
              label={selectedAssigneeLabel}
            />
          }
        />
      </div>

      {hasActiveFilter && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            onChange({
              boardId: filters.boardId,
              search: '',
              priority: undefined,
              status: undefined,
              assigneeId: undefined,
              dueDate: DueDateFilter.ALL,
            })
          }
        >
          <X className="h-3.5 w-3.5" />
          Clear filters
        </Button>
      )}
    </div>
  );
}
