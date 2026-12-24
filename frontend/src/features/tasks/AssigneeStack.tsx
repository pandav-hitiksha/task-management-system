import { UserCircle2 } from 'lucide-react';
import { Avatar } from '../../components/ui';
import { cn } from '../../lib/cn';
import type { TaskAssigneeSummary } from './task.types';

interface AssigneeStackProps {
  assignees: TaskAssigneeSummary[];
  maxVisible?: number;
  showNames?: boolean;
  size?: 'xs' | 'sm';
  className?: string;
}

function shortFirstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

// Reusable overlapping avatar pile with full-name tooltip for multi-assignee tasks.
export function AssigneeStack({
  assignees,
  maxVisible = 3,
  showNames = true,
  size = 'xs',
  className,
}: AssigneeStackProps) {
  if (!assignees || assignees.length === 0) {
    return (
      <span className={cn('inline-flex items-center gap-1.5 text-[var(--text-muted)] whitespace-nowrap', className)}>
        <UserCircle2 className="h-4 w-4 shrink-0 opacity-70" />
        {showNames && <span>Unassigned</span>}
      </span>
    );
  }

  const visible = assignees.slice(0, maxVisible);
  const overflow = assignees.length - visible.length;
  const tooltipText = assignees.map((a) => a.name).join(', ');
  const avatarSizeClass = size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-5 w-5 text-[9px]';

  return (
    <div
      title={`Assigned to: ${tooltipText}`}
      className={cn('inline-flex items-center gap-1.5 min-w-0', className)}
    >
      <div className="flex items-center -space-x-1.5 shrink-0">
        {visible.map((person) => (
          <Avatar
            key={person.id}
            name={person.name}
            src={person.avatarUrl}
            size={size}
            className={cn(
              avatarSizeClass,
              'ring-2 ring-[var(--bg-surface)] shrink-0',
            )}
          />
        ))}
        {overflow > 0 && (
          <span
            className={cn(
              avatarSizeClass,
              'inline-flex items-center justify-center rounded-full bg-[var(--brand-soft)] font-bold text-[var(--brand-text)] ring-2 ring-[var(--bg-surface)] shrink-0 tabular-nums',
            )}
          >
            +{overflow}
          </span>
        )}
      </div>

      {showNames && (
        <span className="truncate font-medium text-[var(--text-secondary)]">
          {assignees.length === 1
            ? assignees[0].name
            : assignees.length === 2
              ? `${shortFirstName(assignees[0].name)}, ${shortFirstName(assignees[1].name)}`
              : `${shortFirstName(assignees[0].name)} +${assignees.length - 1}`}
        </span>
      )}
    </div>
  );
}
