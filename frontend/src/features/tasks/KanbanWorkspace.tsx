import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useMemo, useState } from 'react';
import { canMoveTask, canMoveTaskPerm } from '../../utils/permissions';
import type { BoardDto } from '../boards/board.types';
import { KanbanBoardColumn } from './KanbanBoardColumn';
import { TaskCard } from './TaskCard';
import type { MoveTaskInput, TaskDto } from './task.types';

interface KanbanWorkspaceProps {
  boards: BoardDto[];
  tasks: TaskDto[];
  onAddTask: (boardId: string) => void;
  onEditTask: (task: TaskDto) => void;
  onToggleDone: (task: TaskDto) => void;
  onMoveTask: (taskId: string, input: MoveTaskInput) => void;
  onEditBoard: (board: BoardDto) => void;
  onDeleteBoard: (board: BoardDto) => void;
}

export function KanbanWorkspace({
  boards,
  tasks,
  onAddTask,
  onEditTask,
  onToggleDone,
  onMoveTask,
  onEditBoard,
  onDeleteBoard,
}: KanbanWorkspaceProps) {
  const [activeTask, setActiveTask] = useState<TaskDto | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const boardMap = useMemo(() => {
    const map = new Map<string, BoardDto>();
    for (const board of boards) map.set(board.id, board);
    return map;
  }, [boards]);

  const tasksByBoard = useMemo(() => {
    const map = new Map<string, TaskDto[]>();
    for (const board of boards) map.set(board.id, []);
    for (const task of tasks) {
      const list = map.get(task.boardId);
      if (list) list.push(task);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.position - b.position);
    }
    return map;
  }, [boards, tasks]);

  const handleDragStart = (event: DragStartEvent) => {
    const task = event.active.data.current?.task as TaskDto | undefined;
    if (task) setActiveTask(task);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const draggedTask = active.data.current?.task as TaskDto | undefined;
    if (!draggedTask) return;

    const overId = String(over.id);
    const isBoardDrop = overId.startsWith('board:');
    const targetBoardId = isBoardDrop
      ? overId.slice(6)
      : (over.data.current?.task as TaskDto | undefined)?.boardId;

    if (!targetBoardId) return;

    const sourceBoard = boardMap.get(draggedTask.boardId);
    const targetBoard = boardMap.get(targetBoardId);
    if (!canMoveTask(sourceBoard, targetBoard)) return;

    const targetTasks = (tasksByBoard.get(targetBoardId) ?? []).filter(
      (t) => t.id !== draggedTask.id,
    );

    if (isBoardDrop) {
      const last = targetTasks[targetTasks.length - 1];
      if (draggedTask.boardId === targetBoardId && !last) return;
      onMoveTask(draggedTask.id, {
        targetBoardId,
        afterTaskId: last?.id ?? null,
        beforeTaskId: null,
      });
      return;
    }

    const overIndex = targetTasks.findIndex((t) => t.id === overId);
    if (overIndex === -1) return;

    const prevTask = targetTasks[overIndex - 1];
    const nextTask = targetTasks[overIndex];
    const afterTaskId = prevTask?.id ?? null;
    const beforeTaskId = nextTask?.id ?? null;

    if (
      draggedTask.boardId === targetBoardId &&
      draggedTask.id === overId
    ) {
      return;
    }

    onMoveTask(draggedTask.id, { targetBoardId, afterTaskId, beforeTaskId });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveTask(null)}
    >
      <p className="mb-2 text-[11.5px] text-[var(--text-muted)]">
        Tip: Drag any task card to reorder within a board or move across boards.
      </p>
      <div className="flex gap-4 overflow-x-auto pb-4 pt-1 items-start">
        {boards.map((board) => {
          const isDropBlocked = Boolean(activeTask && !canMoveTaskPerm(board));
          return (
            <KanbanBoardColumn
              key={board.id}
              board={board}
              tasks={tasksByBoard.get(board.id) ?? []}
              isDropBlocked={isDropBlocked}
              onAddTask={onAddTask}
              onEditTask={onEditTask}
              onToggleDone={onToggleDone}
              onEditBoard={onEditBoard}
              onDeleteBoard={onDeleteBoard}
            />
          );
        })}
      </div>

      <DragOverlay>
        {activeTask && (
          <div className="w-[288px]">
            <TaskCard
              task={activeTask}
              canEdit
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
