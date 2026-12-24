import {
  BarChart3,
  Columns3,
  FolderKanban,
  LayoutDashboard,
  Plus,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ConfirmDialog, EmptyState } from '../../components/feedback';
import { AppShell } from '../../components/layout/AppShell';
import { Button, Card, Input, Skeleton } from '../../components/ui';
import { BoardRole, DueDateFilter, TaskStatus } from '../../constants/enums';
import { cn } from '../../lib/cn';
import { useAuth } from '../auth/AuthContext';
import { BoardCard } from '../boards/BoardCard';
import { BoardFormModal } from '../boards/BoardFormModal';
import type { BoardFormValues } from '../boards/board.schema';
import type { BoardDto } from '../boards/board.types';
import {
  useBoards,
  useCreateBoard,
  useDeleteBoard,
  useUpdateBoard,
} from '../boards/useBoards';
import { ReportsView } from '../reports/ReportsView';
import { getPresetDateRange, useAnalyticsReport } from '../reports/useReports';
import { KanbanWorkspace } from '../tasks/KanbanWorkspace';
import { TaskFiltersBar } from '../tasks/TaskFiltersBar';
import { TaskFormModal } from '../tasks/TaskFormModal';
import type { TaskFormValues } from '../tasks/task.schema';
import type { MoveTaskInput, TaskDto, TaskFilters } from '../tasks/task.types';
import {
  useCreateTask,
  useDeleteTask,
  useMoveTask,
  useTasks,
  useUpdateTask,
} from '../tasks/useTasks';

type DashboardTab = 'overview' | 'kanban';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

// Unified executive Dashboard combining Boards overview, Analytics/Reports, and cross-board Kanban.
export function DashboardPage() {
  const { user } = useAuth();
  const { data: boards = [], isLoading: boardsLoading, isError: boardsError } = useBoards();

  const [tab, setTab] = useState<DashboardTab>('overview');
  const [boardSearch, setBoardSearch] = useState('');
  const [filters, setFilters] = useState<TaskFilters>({
    search: '',
    dueDate: DueDateFilter.ALL,
  });
  const [debouncedTaskSearch, setDebouncedTaskSearch] = useState('');

  const [dateState, setDateState] = useState<{
    from: string;
    to: string;
    preset: number | 'custom';
  }>(() => ({ ...getPresetDateRange(30), preset: 30 }));

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedTaskSearch(filters.search ?? ''), 250);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  const {
    data: report,
    isLoading: reportLoading,
    isError: reportError,
  } = useAnalyticsReport(
    { from: dateState.from, to: dateState.to },
    tab === 'overview',
  );

  // Lazy-fetch task cards only when user switches to cross-board Kanban tab.
  const { data: tasks = [], isLoading: tasksLoading } = useTasks(
    { ...filters, search: debouncedTaskSearch },
    tab === 'kanban',
  );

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

  const filteredBoards = useMemo(() => {
    const q = boardSearch.trim().toLowerCase();
    if (!q) return boards;
    return boards.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q),
    );
  }, [boards, boardSearch]);

  const ownedCount = boards.filter((b) => b.role === BoardRole.OWNER).length;
  const sharedCount = boards.length - ownedCount;
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';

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

  const headerTitle = (
    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
      <LayoutDashboard className="h-4 w-4 text-[var(--brand-text)]" />
      <span>Dashboard</span>
    </div>
  );

  return (
    <AppShell headerLeft={headerTitle}>
      <div className="space-y-6">
        {/* Executive hero bar combining greeting, quick stats, mode tabs & primary CTAs */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {getGreeting()}, {firstName}
              </h1>
              <p className="text-xs sm:text-[13px] text-[var(--text-muted)] tabular-nums">
                {boards.length} board{boards.length === 1 ? '' : 's'}
                {sharedCount > 0 ? ` (${ownedCount} owned, ${sharedCount} shared)` : ''}
                {report
                  ? ` • ${report.summary.totalTasks} tasks • ${report.summary.completionRate}% done in ${report.range.days}d`
                  : ' • Unified view of all boards, tasks, and analytics'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Unified mode switcher */}
              <div className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-1">
                <button
                  type="button"
                  onClick={() => setTab('overview')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                    tab === 'overview'
                      ? 'bg-[var(--bg-surface)] text-[var(--brand-text)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                  )}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  Overview
                </button>
                <button
                  type="button"
                  onClick={() => setTab('kanban')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                    tab === 'kanban'
                      ? 'bg-[var(--bg-surface)] text-[var(--brand-text)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                  )}
                >
                  <Columns3 className="h-3.5 w-3.5" />
                  Boards Kanban
                </button>
              </div>

              <Button
                variant="secondary"
                size="sm"
                className="h-9 rounded-xl"
                onClick={() => {
                  setEditingBoard(null);
                  setBoardModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                New Board
              </Button>

              {boards.length > 0 && (
                <Button
                  size="sm"
                  className="h-9 rounded-xl"
                  onClick={() => handleAddTask(undefined)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Task
                </Button>
              )}
            </div>
          </div>
        </Card>

        {boardsLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-4 space-y-3">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-16 w-full" />
              </Card>
            ))}
          </div>
        ) : boardsError ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="Could not load dashboard"
            description="Please refresh the page or check your backend connection."
          />
        ) : boards.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="Create your first board"
            description="Once you add a board, your tasks, charts, workload insights, and Kanban workspace will appear right here."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setEditingBoard(null);
                  setBoardModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Create Board
              </Button>
            }
          />
        ) : tab === 'overview' ? (
          <div className="space-y-6">
            {/* Compact Boards Showcase Grid */}
            <section className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
                    Your Boards
                  </h2>
                  <span className="inline-flex min-w-[22px] items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
                    {filteredBoards.length}
                  </span>
                </div>

                {boards.length > 3 && (
                  <div className="w-full sm:w-60">
                    <Input
                      placeholder="Find a board..."
                      value={boardSearch}
                      onChange={(e) => setBoardSearch(e.target.value)}
                      leftIcon={<Search className="h-3.5 w-3.5" />}
                    />
                  </div>
                )}
              </div>

              {filteredBoards.length === 0 ? (
                <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
                  No boards match "{boardSearch}".
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredBoards.map((board) => (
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
            </section>

            {/* Full Scoped Analytics, Charts, Board Breakdown & Multi-Assignee Workload */}
            <ReportsView
              report={report}
              isLoading={reportLoading}
              isError={reportError}
              from={dateState.from}
              to={dateState.to}
              activePreset={dateState.preset}
              onDateChange={setDateState}
              showBoardBreakdown
              canExport
            />
          </div>
        ) : (
          <div className="space-y-4">
            <TaskFiltersBar
              filters={filters}
              onChange={setFilters}
              assignees={
                user
                  ? [{ id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl }]
                  : []
              }
            />

            {tasksLoading ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="p-4 space-y-3">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-24 w-full" />
                  </Card>
                ))}
              </div>
            ) : (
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
            )}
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
