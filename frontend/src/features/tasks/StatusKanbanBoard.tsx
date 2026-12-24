import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import {
  TASK_STATUS_LABEL,
  TASK_STATUS_VALUES,
  type TaskStatus,
} from '../../constants/enums';
import { cn } from '../../lib/cn';
import { TaskCard } from './TaskCard';
import type { TaskDto } from './task.types';

interface StatusColumnProps {
  status: TaskStatus;
  tasks: TaskDto[];
  canEdit: boolean;
  canCreate: boolean;
  canMove: boolean;
  canChangeStatus: boolean;
  ownerName?: string;
  onAddTask: (status: TaskStatus) => void;
  onEditTask: (task: TaskDto) => void;
  onToggleDone: (task: TaskDto) => void;
}

function StatusColumn({
  status,
  tasks,
  canEdit,
  canCreate,
  canMove,
  canChangeStatus,
  ownerName,
  onAddTask,
  onEditTask,
  onToggleDone,
}: StatusColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `status:${status}`,
    data: { type: 'status', status },
    disabled: !canMove,
  });

  return (
    <section
      ref={setNodeRef}
      className={cn(
        'flex w-[310px] shrink-0 2xl:flex-1 2xl:min-w-[290px] flex-col rounded-[20px] p-3 space-y-3 min-h-[190px] border transition-all',
        isOver && canMove
          ? 'border-[var(--brand)] bg-[var(--brand-soft)] ring-2 ring-[var(--brand)]/25'
          : 'border-[var(--border-default)]/70 bg-[var(--bg-subtle)]',
      )}
    >
      {/* Column header */}
      <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
        <div className="flex items-center gap-2">
          <h3 className="text-[15px] font-bold tracking-[-0.015em] text-[var(--text-primary)]">
            {TASK_STATUS_LABEL[status]}
          </h3>
          <span className="inline-flex min-w-[24px] items-center justify-center rounded-md bg-[var(--bg-surface)] border border-[var(--border-default)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
            {tasks.length}
          </span>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => onAddTask(status)}
            aria-label={`Add task to ${TASK_STATUS_LABEL[status]}`}
            className="flex h-7 w-10 items-center justify-center rounded-lg border border-dashed border-[var(--border-hover)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--brand)] hover:text-[var(--brand-text)] transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 space-y-3">
          {tasks.length === 0 ? (
            <button
              type="button"
              disabled={!canCreate}
              onClick={() => canCreate && onAddTask(status)}
              className={cn(
                'flex h-28 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-hover)] text-center px-4 transition-colors',
                canCreate && 'hover:border-[var(--brand)] hover:bg-[var(--bg-surface)]/60 cursor-pointer',
              )}
            >
              <p className="text-xs text-[var(--text-muted)]">
                {canCreate ? 'Drop task here or click to add' : 'No tasks yet'}
              </p>
            </button>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                canEdit={canEdit}
                canMove={canMove}
                canChangeStatus={canChangeStatus}
                ownerName={ownerName}
                showStatus={false}
                onClick={onEditTask}
                onToggleDone={onToggleDone}
              />
            ))
          )}
        </div>
      </SortableContext>
    </section>
  );
}

interface StatusKanbanBoardProps {
  tasks: TaskDto[];
  canEdit: boolean;
  canCreate?: boolean;
  canMove?: boolean;
  canChangeStatus?: boolean;
  ownerName?: string;
  onAddTask: (status: TaskStatus) => void;
  onEditTask: (task: TaskDto) => void;
  onToggleDone: (task: TaskDto) => void;
  onStatusChange: (task: TaskDto, nextStatus: TaskStatus) => void;
}

export function StatusKanbanBoard({
  tasks,
  canEdit,
  canCreate = canEdit,
  canMove = canEdit,
  canChangeStatus = canEdit,
  ownerName,
  onAddTask,
  onEditTask,
  onToggleDone,
  onStatusChange,
}: StatusKanbanBoardProps) {
  const [activeTask, setActiveTask] = useState<TaskDto | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragStart = (event: DragStartEvent) => {
    const task = event.active.data.current?.task as TaskDto | undefined;
    if (task) setActiveTask(task);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    if (!canMove) return;
    const { active, over } = event;
    if (!over) return;

    const dragged = active.data.current?.task as TaskDto | undefined;
    if (!dragged) return;

    const overId = String(over.id);
    const nextStatus = overId.startsWith('status:')
      ? (Number(overId.slice(7)) as TaskStatus)
      : (over.data.current?.task as TaskDto | undefined)?.status;

    if (!nextStatus || nextStatus === dragged.status) return;
    onStatusChange(dragged, nextStatus);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveTask(null)}
    >
      <div className="flex gap-3.5 overflow-x-auto pb-4 items-start">
        {TASK_STATUS_VALUES.map((status) => (
          <StatusColumn
            key={status}
            status={status}
            tasks={tasks.filter((t) => t.status === status)}
            canEdit={canEdit}
            canCreate={canCreate}
            canMove={canMove}
            canChangeStatus={canChangeStatus}
            ownerName={ownerName}
            onAddTask={onAddTask}
            onEditTask={onEditTask}
            onToggleDone={onToggleDone}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask && (
          <div className="w-[290px]">
            <TaskCard
              task={activeTask}
              canEdit
              ownerName={ownerName}
              showStatus={false}
              onClick={() => {}}
              onToggleDone={() => {}}
              isOverlay
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
