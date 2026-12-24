import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui';
import { cn } from '../../lib/cn';
import {
  canCreateTask,
  canDeleteBoard,
  canEditBoard,
  canEditTask,
  canMoveTaskPerm,
  getRoleLabel,
} from '../../utils/permissions';
import type { BoardDto } from '../boards/board.types';
import { TaskCard } from './TaskCard';
import type { TaskDto } from './task.types';

interface KanbanBoardColumnProps {
  board: BoardDto;
  tasks: TaskDto[];
  isDropBlocked: boolean;
  onAddTask: (boardId: string) => void;
  onEditTask: (task: TaskDto) => void;
  onToggleDone: (task: TaskDto) => void;
  onEditBoard: (board: BoardDto) => void;
  onDeleteBoard: (board: BoardDto) => void;
}

export function KanbanBoardColumn({
  board,
  tasks,
  isDropBlocked,
  onAddTask,
  onEditTask,
  onToggleDone,
  onEditBoard,
  onDeleteBoard,
}: KanbanBoardColumnProps) {
  const canCreate = canCreateTask(board);
  const canEdit = canEditTask(board);
  const canMove = canMoveTaskPerm(board);
  const canRename = canEditBoard(board);
  const canRemove = canDeleteBoard(board);

  const { setNodeRef, isOver } = useDroppable({
    id: `board:${board.id}`,
    data: { type: 'board', boardId: board.id, role: board.role },
    disabled: !canMove,
  });

  return (
    <section
      ref={setNodeRef}
      className={cn(
        'flex w-[340px] shrink-0 flex-col rounded-[22px] p-3.5 space-y-3 border transition-all',
        isOver && canMove
          ? 'border-[var(--brand)] bg-[var(--brand-soft)] ring-2 ring-[var(--brand)]/25'
          : 'border-[var(--border-default)]/70 bg-[var(--bg-subtle)]',
        isDropBlocked && 'opacity-70',
      )}
    >
      {/* Scopeboard-style column header */}
      <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: board.color }}
          />
          <Link
            to={`/boards/${board.id}`}
            className="truncate text-[15px] font-bold tracking-[-0.015em] text-[var(--text-primary)] hover:text-[var(--brand-text)]"
          >
            {board.name}
          </Link>
          <span className="inline-flex min-w-[24px] items-center justify-center rounded-md bg-[var(--bg-surface)] border border-[var(--border-default)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
            {tasks.length}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!canEdit && !canCreate && (
            <Badge variant="neutral" className="gap-1">
              <Lock className="h-2.5 w-2.5" />
              {getRoleLabel(board.role)}
            </Badge>
          )}
          {canRename && (
            <button
              type="button"
              aria-label={`Edit ${board.name}`}
              onClick={() => onEditBoard(board)}
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          {canRemove && (
            <button
              type="button"
              aria-label={`Delete ${board.name}`}
              onClick={() => onDeleteBoard(board)}
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={() => onAddTask(board.id)}
              aria-label={`Add task to ${board.name}`}
              className="flex h-7 w-10 items-center justify-center rounded-lg border border-dashed border-[var(--border-hover)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--brand)] hover:text-[var(--brand-text)] transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Tasks stack flows naturally with the page scroll */}
      <div className="flex-1 space-y-3 min-h-[200px]">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.length === 0 ? (
            <div className="flex h-28 flex-col items-center justify-center rounded-2xl border border-dashed border-[#D7E0E0] dark:border-[#263636] px-3 text-center">
              <p className="text-xs text-[var(--text-muted)]">
                {canCreate ? 'Drop task here or click +' : 'No tasks yet.'}
              </p>
            </div>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                canEdit={canEdit}
                canMove={canMove}
                ownerName={board.ownerName}
                onClick={onEditTask}
                onToggleDone={onToggleDone}
              />
            ))
          )}
        </SortableContext>
      </div>
    </section>
  );
}
