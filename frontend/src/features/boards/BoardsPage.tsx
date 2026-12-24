import { Columns3, FolderKanban, LayoutGrid, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConfirmDialog, EmptyState } from '../../components/feedback';
import { AppShell } from '../../components/layout/AppShell';
import { Button, Card, Skeleton } from '../../components/ui';
import { DueDateFilter, TaskStatus } from '../../constants/enums';
import { cn } from '../../lib/cn';
import { BoardCard } from './BoardCard';
import { BoardFormModal } from './BoardFormModal';
import type { BoardFormValues } from './board.schema';
import type { BoardDto } from './board.types';
import {
  useBoards,
  useCreateBoard,
  useDeleteBoard,
  useUpdateBoard,
} from './useBoards';
import { useAuth } from '../auth/AuthContext';
import { DashboardSummaryStrip } from '../dashboard/DashboardSummaryStrip';
import { KanbanWorkspace } from '../tasks/KanbanWorkspace';
import { TaskFiltersBar } from '../tasks/TaskFiltersBar';
import { TaskFormModal } from '../tasks/TaskFormModal';
import type { TaskFormValues } from '../tasks/task.schema';
import type { MoveTaskInput, TaskDto, TaskFilters } from '../tasks/task.types';
import {
  useCreateTask,
  useDashboardSummary,
  useDeleteTask,
  useMoveTask,
  useTasks,
  useUpdateTask,
} from '../tasks/useTasks';

type ViewMode = 'kanban' | 'grid';

export function BoardsPage() {
  const { user } = useAuth();
  const { data: boards = [], isLoading: boardsLoading, isError } = useBoards();
  const { data: summary, isLoading: summaryLoading } = useDashboardSummary();

  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [filters, setFilters] = useState<TaskFilters>({
    search: '',
    dueDate: DueDateFilter.ALL,
  });
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(filters.search ?? ''), 250);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  const queryFilters: TaskFilters = {
    ...filters,
    search: debouncedSearch,
  };
  const { data: tasks = [], isLoading: tasksLoading } = useTasks(queryFilters);

  const createBoard = useCreateBoard();
  const updateBoard = useUpdateBoard();
  const deleteBoard = useDeleteBoard();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const moveTask = useMoveTask();

  const [boardModalOpen, setBoardModalOpen] = useState(false);
  const [editingBoard, setEditingBoard] = useState<BoardDto | null>(null);
  const [deletingBoard, setDeletingBoard] = useState<BoardDto | null>(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskDefaultBoardId, setTaskDefaultBoardId] = useState<string | undefined>(undefined);
  const [editingTask, setEditingTask] = useState<TaskDto | null>(null);
  const [deletingTask, setDeletingTask] = useState<TaskDto | null>(null);

  const handleBoardSubmit = async (values: BoardFormValues) => {
    if (editingBoard) {
      await updateBoard.mutateAsync({ boardId: editingBoard.id, input: values });
    } else {
      await createBoard.mutateAsync(values);
    }
  };

  const handleAddTask = (boardId?: string) => {
    setEditingTask(null);
    setTaskDefaultBoardId(boardId);
    setTaskModalOpen(true);
  };

  const handleEditTask = (task: TaskDto) => {
    setEditingTask(task);
    setTaskDefaultBoardId(task.boardId);
    setTaskModalOpen(true);
  };

  const handleTaskSubmit = async (values: TaskFormValues) => {
    const payload = {
      title: values.title,
      description: values.description,
      priority: values.priority,
      status: values.status,
      dueDate: values.dueDate ? values.dueDate : null,
      assigneeIds: values.assigneeIds ?? [],
    };
    if (editingTask) {
      await updateTask.mutateAsync({ taskId: editingTask.id, payload });
    } else {
      await createTask.mutateAsync({ boardId: values.boardId, payload });
    }
  };

  const handleToggleDone = (task: TaskDto) => {
    const nextStatus = task.status === TaskStatus.DONE ? TaskStatus.TODO : TaskStatus.DONE;
    updateTask.mutate({ taskId: task.id, payload: { status: nextStatus } });
  };

  const handleMoveTask = (taskId: string, input: MoveTaskInput) => {
    moveTask.mutate({ taskId, input });
  };

  return (
    <AppShell title="Workspace">
      <div className="space-y-6">
        {/* Heading & primary actions */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Workspace Overview
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Track tasks, filter priorities, and drag cards seamlessly across boards.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* View toggle */}
            <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  viewMode === 'kanban'
                    ? 'bg-[var(--brand-soft)] text-[var(--brand-text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                )}
              >
                <Columns3 className="h-3.5 w-3.5" />
                Board
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  viewMode === 'grid'
                    ? 'bg-[var(--brand-soft)] text-[var(--brand-text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                All Boards
              </button>
            </div>

            {boards.length > 0 && (
              <Button size="sm" onClick={() => handleAddTask(undefined)}>
                <Plus className="h-3.5 w-3.5" />
                New Task
              </Button>
            )}
          </div>
        </div>

        {/* Executive KPI summary */}
        <DashboardSummaryStrip summary={summary} loading={summaryLoading} />

        {/* Filter bar for Kanban mode */}
        {viewMode === 'kanban' && boards.length > 0 && (
          <TaskFiltersBar
            filters={filters}
            onChange={setFilters}
            assignees={
              user
                ? [{ id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl }]
                : []
            }
          />
        )}

        {/* Main workspace content */}
        {boardsLoading || (viewMode === 'kanban' && tasksLoading) ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-4 space-y-3">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-16 w-full" />
              </Card>
            ))}
          </div>
        ) : isError ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="Could not load workspace"
            description="Please refresh the page or check your backend connection."
          />
        ) : boards.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="No boards yet"
            description="Create your first board to start adding tasks, tracking KPIs, and collaborating."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setEditingBoard(null);
                  setBoardModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Create your first board
              </Button>
            }
          />
        ) : viewMode === 'kanban' ? (
          <KanbanWorkspace
            boards={boards}
            tasks={tasks}
            onAddTask={(boardId) => handleAddTask(boardId)}
            onEditTask={handleEditTask}
            onToggleDone={handleToggleDone}
            onMoveTask={handleMoveTask}
            onEditBoard={(b) => {
              setEditingBoard(b);
              setBoardModalOpen(true);
            }}
            onDeleteBoard={setDeletingBoard}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {boards.map((board) => (
              <BoardCard
                key={board.id}
                board={board}
                onEdit={(b) => {
                  setEditingBoard(b);
                  setBoardModalOpen(true);
                }}
                onDelete={setDeletingBoard}
              />
            ))}
          </div>
        )}
      </div>

      <BoardFormModal
        open={boardModalOpen}
        onClose={() => setBoardModalOpen(false)}
        onSubmit={handleBoardSubmit}
        initialBoard={editingBoard}
        loading={createBoard.isPending || updateBoard.isPending}
      />

      <ConfirmDialog
        open={Boolean(deletingBoard)}
        onClose={() => setDeletingBoard(null)}
        onConfirm={async () => {
          if (!deletingBoard) return;
          await deleteBoard.mutateAsync(deletingBoard.id);
          setDeletingBoard(null);
        }}
        title="Delete board"
        description={`Delete "${deletingBoard?.name}" and all tasks inside it? This cannot be undone.`}
        confirmLabel="Delete board"
        loading={deleteBoard.isPending}
      />

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSubmit={handleTaskSubmit}
        onDelete={setDeletingTask}
        boards={boards}
        assignees={
          user
            ? [{ id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl }]
            : []
        }
        defaultBoardId={taskDefaultBoardId}
        initialTask={editingTask}
        loading={createTask.isPending || updateTask.isPending}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={async () => {
          if (!deletingTask) return;
          await deleteTask.mutateAsync(deletingTask.id);
          setDeletingTask(null);
        }}
        title="Delete task"
        description={`Delete "${deletingTask?.title}"? This action cannot be undone.`}
        confirmLabel="Delete task"
        loading={deleteTask.isPending}
      />
    </AppShell>
  );
}
