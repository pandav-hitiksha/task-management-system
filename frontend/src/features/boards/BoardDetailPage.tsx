import {
  ArrowLeft,
  BarChart3,
  ChevronRight,
  Columns3,
  Layers,
  List,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmDialog, EmptyState } from '../../components/feedback';
import { AppShell } from '../../components/layout/AppShell';
import { Badge, Button, Card, Skeleton, Tooltip } from '../../components/ui';
import { DueDateFilter, TaskStatus } from '../../constants/enums';
import { cn } from '../../lib/cn';
import type { TaskAssigneeSummary } from '../tasks/task.types';
import {
  canAssignTasks,
  canBulkUpdateTasks,
  canChangeTaskStatus,
  canCreateTask,
  canDeleteBoard,
  canDeleteTask,
  canEditBoard,
  canEditTask,
  canExportReports,
  canManageMembers,
  canMoveTaskPerm,
  canViewReports,
  getRoleLabel,
} from '../../utils/permissions';
import { useAuth } from '../auth/AuthContext';
import { ShareBoardDialog } from '../members/ShareBoardDialog';
import { useBoardMembers } from '../members/useMembers';
import { BoardPresenceStack } from '../realtime/BoardPresenceStack';
import { useSocket } from '../realtime/SocketContext';
import { ReportsView } from '../reports/ReportsView';
import { getPresetDateRange, useAnalyticsReport } from '../reports/useReports';
import { AssigneeStack } from '../tasks/AssigneeStack';
import { StatusKanbanBoard } from '../tasks/StatusKanbanBoard';
import { TaskFiltersBar } from '../tasks/TaskFiltersBar';
import { TaskFormModal } from '../tasks/TaskFormModal';
import { TaskGroupedList } from '../tasks/TaskGroupedList';
import type { TaskFormValues } from '../tasks/task.schema';
import type { TaskDto, TaskFilters } from '../tasks/task.types';
import {
  useBulkUpdateTasks,
  useCreateTask,
  useDeleteTask,
  useTasks,
  useUpdateTask,
} from '../tasks/useTasks';
import { BoardFormModal } from './BoardFormModal';
import type { BoardFormValues } from './board.schema';
import { useBoard, useBoards, useDeleteBoard, useUpdateBoard } from './useBoards';

type DetailView = 'board' | 'list' | 'analytics';

export function BoardDetailPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: board, isLoading, isError } = useBoard(boardId);
  const { data: allBoards = [] } = useBoards();
  const { data: boardMembers = [] } = useBoardMembers(board ? board.id : undefined);
  const { socket } = useSocket();

  const [view, setView] = useState<DetailView>('board');
  const [filters, setFilters] = useState<TaskFilters>({
    boardId,
    search: '',
    dueDate: DueDateFilter.ALL,
  });
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [reportRange, setReportRange] = useState<{
    from: string;
    to: string;
    preset: number | 'custom';
  }>(() => ({ ...getPresetDateRange(30), preset: 30 }));

  useEffect(() => {
    setFilters((prev) => ({ ...prev, boardId }));
  }, [boardId]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(filters.search ?? ''), 250);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  // Subscribe socket to active board room for live presence & updates.
  useEffect(() => {
    if (!socket || !board?.id) return;
    socket.emit('board:join', board.id);
    return () => {
      socket.emit('board:leave', board.id);
    };
  }, [socket, board?.id]);

  const { data: tasks = [], isLoading: tasksLoading } = useTasks({
    ...filters,
    boardId,
    search: debouncedSearch,
  });

  const canCreate = canCreateTask(board);
  const canEdit = canEditTask(board);
  const canStatus = canChangeTaskStatus(board);
  const canAssign = canAssignTasks(board);
  const canBulk = canBulkUpdateTasks(board);
  const canDelete = canDeleteTask(board);
  const canMove = canMoveTaskPerm(board);
  const canReports = canViewReports(board);
  const canExport = canExportReports(board);
  const canShare = canManageMembers(board);
  const canRenameBoard = canEditBoard(board);
  const canRemoveBoard = canDeleteBoard(board);

  // If analytics permission is revoked dynamically, switch back to Board tab.
  useEffect(() => {
    if (board && !canReports && view === 'analytics') {
      setView('board');
    }
  }, [board, canReports, view]);

  const {
    data: report,
    isLoading: reportLoading,
    isError: reportError,
  } = useAnalyticsReport(
    {
      boardId,
      from: reportRange.from,
      to: reportRange.to,
    },
    Boolean(board && canReports && view === 'analytics'),
  );

  const updateBoard = useUpdateBoard();
  const deleteBoard = useDeleteBoard();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const bulkUpdateTasks = useBulkUpdateTasks();
  const deleteTask = useDeleteTask();

  const [editBoardOpen, setEditBoardOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [deleteBoardOpen, setDeleteBoardOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskDefaultStatus, setTaskDefaultStatus] = useState<TaskStatus>(TaskStatus.TODO);
  const [editingTask, setEditingTask] = useState<TaskDto | null>(null);
  const [deletingTask, setDeletingTask] = useState<TaskDto | null>(null);

  const openCreateTask = (status: TaskStatus = TaskStatus.TODO) => {
    setEditingTask(null);
    setTaskDefaultStatus(status);
    setTaskModalOpen(true);
  };

  const openEditTask = (task: TaskDto) => {
    setEditingTask(task);
    setTaskDefaultStatus(task.status);
    setTaskModalOpen(true);
  };

  const handleBoardUpdate = async (values: BoardFormValues) => {
    if (!board) return;
    await updateBoard.mutateAsync({ boardId: board.id, input: values });
  };

  const handleBoardDelete = async () => {
    if (!board) return;
    await deleteBoard.mutateAsync(board.id);
    setDeleteBoardOpen(false);
    navigate('/', { replace: true });
  };

  const handleTaskSubmit = async (values: TaskFormValues) => {
    if (!board) return;
    if (editingTask) {
      const payload: Record<string, unknown> = {};
      if (canEdit) {
        payload.title = values.title;
        payload.description = values.description;
        payload.priority = values.priority;
        payload.dueDate = values.dueDate ? values.dueDate : null;
      }
      if (canStatus) {
        payload.status = values.status;
      }
      if (canAssign) {
        payload.assigneeIds = values.assigneeIds ?? [];
      }
      await updateTask.mutateAsync({ taskId: editingTask.id, payload });
    } else {
      await createTask.mutateAsync({
        boardId: board.id,
        payload: {
          title: values.title,
          description: values.description,
          priority: values.priority,
          status: values.status,
          dueDate: values.dueDate ? values.dueDate : null,
          assigneeIds: canAssign ? (values.assigneeIds ?? []) : [],
        },
      });
    }
  };

  const handleToggleDone = (task: TaskDto) => {
    const nextStatus = task.status === TaskStatus.DONE ? TaskStatus.TODO : TaskStatus.DONE;
    updateTask.mutate({ taskId: task.id, payload: { status: nextStatus } });
  };

  if (isLoading) {
    return (
      <AppShell title="Loading board...">
        <Card className="p-6 space-y-3">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </Card>
      </AppShell>
    );
  }

  if (isError || !board) {
    return (
      <AppShell title="Board not found">
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="Board not found"
          description="This board may have been deleted or you do not have access to it."
          action={
            <Link to="/">
              <Button variant="secondary" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Workspace
              </Button>
            </Link>
          }
        />
      </AppShell>
    );
  }

  const assignableUsers =
    boardMembers.length > 0
      ? boardMembers.map((m) => ({
          id: m.userId,
          name: m.name,
          email: m.email,
          avatarUrl: m.avatarUrl,
        }))
      : user
        ? [{ id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl }]
        : [];
  const assignedPeople = (() => {
    const map = new Map<string, TaskAssigneeSummary>();
    for (const task of tasks) {
      const list =
        task.assignees && task.assignees.length > 0
          ? task.assignees
          : task.assignee
            ? [task.assignee]
            : [];
      for (const person of list) {
        if (!map.has(person.id)) map.set(person.id, person);
      }
    }
    return [...map.values()];
  })();

  const navbarBreadcrumb = (
    <div className="flex items-center gap-1.5 min-w-0 text-sm">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors shrink-0"
      >
        <ArrowLeft className="h-4 w-4" />
        <span className="hidden sm:inline">Workspace</span>
      </Link>
      <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]/70 shrink-0" />
      <span className="inline-flex items-center gap-2 min-w-0 font-semibold text-[var(--text-primary)]">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: board.color }}
        />
        <span className="truncate">{board.name}</span>
      </span>
    </div>
  );

  return (
    <AppShell headerLeft={navbarBreadcrumb}>
      <div className="space-y-4">
        {/* Clean boxed board header with corner icon actions & unified view tabs */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)]">
                <span
                  className="h-4 w-4 rounded-full shadow-sm"
                  style={{ backgroundColor: board.color }}
                />
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-[22px] font-bold tracking-[-0.02em] text-[var(--text-primary)] leading-tight">
                    {board.name}
                  </h1>
                  <Badge variant="brand" className="uppercase tracking-wider text-[10px]">
                    {getRoleLabel(board.role)}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <span>{board.description || 'Organize deliverables and track progress.'}</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Users className="h-3 w-3" />
                    {board.memberCount} member{board.memberCount === 1 ? '' : 's'}
                  </span>
                  <span className="tabular-nums">{board.taskCount} tasks</span>
                  <span className="text-[var(--text-muted)]">
                    Created by <strong className="font-medium text-[var(--text-secondary)]">{board.ownerName}</strong>
                  </span>
                </p>
              </div>
            </div>

            {/* Top-right corner icon-only actions with tooltips */}
            <div className="flex flex-wrap items-center gap-2 shrink-0 sm:justify-end">
              <BoardPresenceStack boardId={board.id} />

              <Tooltip label={canShare ? 'Share board' : 'View members'}>
                <button
                  type="button"
                  aria-label="Share board"
                  onClick={() => setShareOpen(true)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--brand)] hover:text-[var(--brand-text)] hover:bg-[var(--brand-soft)] transition-colors cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                </button>
              </Tooltip>

              {canCreate && (
                <Tooltip label="Add task">
                  <button
                    type="button"
                    aria-label="Add task"
                    onClick={() => openCreateTask(TaskStatus.TODO)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand)] text-white shadow-sm hover:bg-[var(--brand-hover)] transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </Tooltip>
              )}
              {canRenameBoard && (
                <Tooltip label="Edit board">
                  <button
                    type="button"
                    aria-label="Edit board"
                    onClick={() => setEditBoardOpen(true)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--brand)] hover:text-[var(--brand-text)] hover:bg-[var(--brand-soft)] transition-colors cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </Tooltip>
              )}
              {canRemoveBoard && (
                <Tooltip label="Delete board">
                  <button
                    type="button"
                    aria-label="Delete board"
                    onClick={() => setDeleteBoardOpen(true)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--danger)]/40 hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Tooltip>
              )}
            </div>
          </div>

          {/* Unified segmented tabs: Board | List | Analytics */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-default)] pt-3.5">
            <div className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-1">
              {(
                [
                  { id: 'board', label: 'Board', icon: Columns3, visible: true },
                  { id: 'list', label: 'List', icon: List, visible: true },
                  { id: 'analytics', label: 'Analytics', icon: BarChart3, visible: canReports },
                ] as const
              )
                .filter((tab) => tab.visible)
                .map((tab) => {
                const Icon = tab.icon;
                const active = view === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setView(tab.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--brand-text)] shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {view !== 'analytics' && (
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Assigned:
                </span>
                {assignedPeople.length > 0 ? (
                  <AssigneeStack
                    assignees={assignedPeople}
                    maxVisible={6}
                    showNames={false}
                    size="sm"
                  />
                ) : (
                  <span className="text-[11px] text-[var(--text-muted)]">
                    No teammates assigned yet
                  </span>
                )}
                {assignedPeople.length > 0 && (
                  <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate max-w-[260px]">
                    {assignedPeople.length === 1
                      ? assignedPeople[0].name
                      : assignedPeople.length <= 2
                        ? assignedPeople.map((p) => p.name.split(/\s+/)[0]).join(', ')
                        : `${assignedPeople.length} teammates`}
                  </span>
                )}
              </div>
            )}
          </div>
        </Card>

        {/* Task filter bar (hidden on Analytics tab which uses Date Range Filter) */}
        {view !== 'analytics' && (
          <TaskFiltersBar
            filters={filters}
            onChange={setFilters}
            showStatus={view === 'list'}
            assignees={assignableUsers}
          />
        )}

        {/* Active tab content */}
        {view === 'analytics' ? (
          <ReportsView
            report={report}
            isLoading={reportLoading}
            isError={reportError}
            from={reportRange.from}
            to={reportRange.to}
            activePreset={reportRange.preset}
            onDateChange={setReportRange}
            showBoardBreakdown={false}
            canExport={canExport}
          />
        ) : tasksLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="p-4 space-y-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-28 w-full" />
              </Card>
            ))}
          </div>
        ) : view === 'board' ? (
          <StatusKanbanBoard
            tasks={tasks}
            canEdit={canEdit}
            canCreate={canCreate}
            canMove={canMove}
            canChangeStatus={canStatus}
            ownerName={board.ownerName}
            onAddTask={openCreateTask}
            onEditTask={openEditTask}
            onToggleDone={handleToggleDone}
            onStatusChange={(task, nextStatus) =>
              updateTask.mutate({ taskId: task.id, payload: { status: nextStatus } })
            }
          />
        ) : (
          <TaskGroupedList
            tasks={tasks}
            canEdit={canEdit}
            canCreate={canCreate}
            canDelete={canDelete}
            canChangeStatus={canStatus}
            canBulkUpdate={canBulk}
            onAddTask={openCreateTask}
            onEditTask={openEditTask}
            onDeleteTask={setDeletingTask}
            onQuickUpdate={(taskId, payload) => updateTask.mutate({ taskId, payload })}
            onBulkUpdate={async (taskIds, payload) => {
              await bulkUpdateTasks.mutateAsync({ taskIds, ...payload });
            }}
          />
        )}
      </div>

      <BoardFormModal
        open={editBoardOpen}
        onClose={() => setEditBoardOpen(false)}
        onSubmit={handleBoardUpdate}
        initialBoard={board}
        loading={updateBoard.isPending}
      />

      <ShareBoardDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        boardId={board.id}
        boardName={board.name}
        userRole={board.role}
        userPermissions={board.permissions}
      />

      <ConfirmDialog
        open={deleteBoardOpen}
        onClose={() => setDeleteBoardOpen(false)}
        onConfirm={() => void handleBoardDelete()}
        title="Delete board"
        description={`Delete "${board.name}" and all tasks inside it? This cannot be undone.`}
        confirmLabel="Delete board"
        loading={deleteBoard.isPending}
      />

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSubmit={handleTaskSubmit}
        onDelete={setDeletingTask}
        boards={allBoards}
        assignees={assignableUsers}
        defaultBoardId={board.id}
        defaultStatus={taskDefaultStatus}
        initialTask={editingTask}
        readOnly={editingTask ? !canEdit : !canCreate}
        canDelete={canDelete}
        canChangeStatus={editingTask ? canStatus : canCreate}
        canAssign={canAssign}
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
