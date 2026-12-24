import { CheckSquare, Pencil, Trash2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui';
import { BoardRole } from '../../constants/enums';
import { canDeleteBoard, canEditBoard, getRoleLabel } from '../../utils/permissions';
import type { BoardDto } from './board.types';

interface BoardCardProps {
  board: BoardDto;
  onEdit: (board: BoardDto) => void;
  onDelete: (board: BoardDto) => void;
}

function getRoleBadgeVariant(role: BoardRole) {
  if (role === BoardRole.OWNER) return 'brand' as const;
  if (role === BoardRole.WRITE) return 'success' as const;
  return 'neutral' as const;
}

export function BoardCard({ board, onEdit, onDelete }: BoardCardProps) {
  const canRename = canEditBoard(board);
  const canRemove = canDeleteBoard(board);
  const updatedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(board.updatedAt));

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] transition-all hover:border-[var(--border-hover)] hover:shadow-md">
      <div className="h-1.5 w-full" style={{ backgroundColor: board.color }} />

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/boards/${board.id}`}
            className="flex min-w-0 items-center gap-2 focus:outline-none"
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: board.color }}
            />
            <h3 className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--brand-text)] transition-colors">
              {board.name}
            </h3>
          </Link>

          <div className="flex shrink-0 items-center gap-1">
            {(canRename || canRemove) && (
              <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                {canRename && (
                  <button
                    type="button"
                    aria-label={`Edit ${board.name}`}
                    onClick={() => onEdit(board)}
                    className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
                {canRemove && (
                  <button
                    type="button"
                    aria-label={`Delete ${board.name}`}
                    onClick={() => onDelete(board)}
                    className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <Link to={`/boards/${board.id}`} className="mt-1.5 flex-1">
          <p className="line-clamp-2 text-xs text-[var(--text-muted)] min-h-[2rem]">
            {board.description || 'No description added yet.'}
          </p>
        </Link>

        {/* Clean 2-row footer: counts + access badge, then owner + updated date */}
        <div className="mt-3.5 space-y-2 border-t border-[var(--border-default)] pt-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <CheckSquare className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                {board.taskCount} tasks
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                {board.memberCount}
              </span>
            </div>
            <Badge variant={getRoleBadgeVariant(board.role)} className="shrink-0">
              {getRoleLabel(board.role)}
            </Badge>
          </div>

          <div className="flex items-center justify-between gap-2 text-[10.5px] text-[var(--text-muted)]">
            <span className="truncate">
              Owner:{' '}
              <strong className="font-medium text-[var(--text-secondary)]">
                {board.ownerName}
              </strong>
            </span>
            <span className="shrink-0 whitespace-nowrap tabular-nums">
              Updated {updatedDate}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
