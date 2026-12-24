import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Avatar, Button, DatePicker, Input, Modal, Select, Textarea } from '../../components/ui';
import {
  BoardRole,
  TASK_PRIORITY_OPTIONS,
  TASK_STATUS_OPTIONS,
  TaskPriority,
  TaskStatus,
} from '../../constants/enums';
import type { BoardDto } from '../boards/board.types';
import { TaskCommentsPanel } from '../comments/TaskCommentsPanel';
import { TaskTimerPanel } from '../timeTracking/TaskTimerPanel';
import { MultiAssigneePicker } from './MultiAssigneePicker';
import { toDateInputValue } from './task.helpers';
import { taskFormSchema, type TaskFormValues } from './task.schema';
import type { TaskAssigneeSummary, TaskDto } from './task.types';

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: TaskFormValues) => Promise<void>;
  onDelete?: (task: TaskDto) => void;
  boards: BoardDto[];
  assignees?: TaskAssigneeSummary[];
  defaultBoardId?: string;
  defaultStatus?: TaskStatus;
  initialTask?: TaskDto | null;
  loading?: boolean;
  readOnly?: boolean;
  canDelete?: boolean;
  canChangeStatus?: boolean;
  canAssign?: boolean;
}

export function TaskFormModal({
  open,
  onClose,
  onSubmit,
  onDelete,
  boards,
  assignees = [],
  defaultBoardId,
  defaultStatus,
  initialTask,
  loading = false,
  readOnly = false,
  canDelete = !readOnly,
  canChangeStatus = !readOnly,
  canAssign = !readOnly,
}: TaskFormModalProps) {
  const isEditing = Boolean(initialTask);
  const canSave = !readOnly || (isEditing && (canChangeStatus || canAssign));

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      boardId: defaultBoardId ?? boards[0]?.id ?? '',
      title: '',
      description: '',
      priority: TaskPriority.MEDIUM,
      status: TaskStatus.TODO,
      dueDate: '',
      assigneeIds: [],
    },
  });

  const dueDateValue = watch('dueDate');
  const assigneeIdsValue = watch('assigneeIds') ?? [];

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      const existingIds =
        initialTask.assigneeIds && initialTask.assigneeIds.length > 0
          ? initialTask.assigneeIds
          : initialTask.assigneeId
            ? [initialTask.assigneeId]
            : [];
      reset({
        boardId: initialTask.boardId,
        title: initialTask.title,
        description: initialTask.description,
        priority: initialTask.priority,
        status: initialTask.status,
        dueDate: toDateInputValue(initialTask.dueDate),
        assigneeIds: existingIds,
      });
    } else {
      reset({
        boardId: defaultBoardId ?? boards[0]?.id ?? '',
        title: '',
        description: '',
        priority: TaskPriority.MEDIUM,
        status: defaultStatus ?? TaskStatus.TODO,
        dueDate: '',
        assigneeIds: [],
      });
    }
  }, [open, initialTask, defaultBoardId, defaultStatus, boards, reset]);

  const handleFormSubmit = async (values: TaskFormValues) => {
    if (!canSave) return;
    await onSubmit(values);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth={isEditing ? '2xl' : 'lg'}
      title={readOnly ? 'Task details' : isEditing ? 'Edit task' : 'Create new task'}
      description={
        readOnly
          ? 'You have read-only access to this task.'
          : isEditing
            ? 'Update task details, priority, status, or due date.'
            : 'Add a task to track progress on your board.'
      }
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <div>
            {isEditing && canDelete && onDelete && initialTask && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onClose();
                  onDelete(initialTask);
                }}
              >
                <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                <span className="text-[var(--danger)]">Delete</span>
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
              {canSave ? 'Cancel' : 'Close'}
            </Button>
            {canSave && (
              <Button size="sm" loading={loading} type="submit" form="task-form">
                {isEditing ? 'Save changes' : 'Create task'}
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className={isEditing && initialTask ? 'grid gap-6 lg:grid-cols-12 items-start' : undefined}>
        <form
          id="task-form"
          onSubmit={handleSubmit(handleFormSubmit)}
          className={isEditing && initialTask ? 'lg:col-span-7 space-y-4' : 'space-y-4'}
          noValidate
        >
          {isEditing && initialTask?.createdByUser && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/60 px-3 py-2 text-[11.5px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-2 min-w-0">
                <span>Created by</span>
                <Avatar
                  name={initialTask.createdByUser.name}
                  src={initialTask.createdByUser.avatarUrl}
                  size="xs"
                  className="h-5 w-5 text-[9px] shrink-0"
                />
                <span className="truncate font-semibold text-[var(--text-primary)]">
                  {initialTask.createdByUser.name}
                </span>
              </span>
              <span className="tabular-nums shrink-0">
                {new Intl.DateTimeFormat('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                }).format(new Date(initialTask.createdAt))}
              </span>
            </div>
          )}

          {!isEditing && boards.length > 0 && (
            <Select
              label="Board"
              options={boards.map((b) => ({ value: b.id, label: b.name }))}
              disabled={readOnly || Boolean(defaultBoardId)}
              error={errors.boardId?.message}
              {...register('boardId')}
            />
          )}

          <Input
            label="Title"
            placeholder="e.g. Finalize API error handling"
            autoFocus={!readOnly}
            required
            disabled={readOnly}
            error={errors.title?.message}
            {...register('title')}
          />

          <Textarea
            label="Description"
            placeholder="Optional details, acceptance criteria, or notes..."
            rows={4}
            disabled={readOnly}
            error={errors.description?.message}
            {...register('description')}
          />

          {assignees.length > 0 && (
            <MultiAssigneePicker
              label="Assignees"
              options={assignees}
              selectedIds={assigneeIdsValue}
              onChange={(nextIds) =>
                setValue('assigneeIds', nextIds, { shouldValidate: true, shouldDirty: true })
              }
              disabled={!canAssign}
              error={errors.assigneeIds?.message}
            />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Priority"
              options={TASK_PRIORITY_OPTIONS}
              disabled={readOnly}
              error={errors.priority?.message}
              {...register('priority')}
            />
            <Select
              label="Status"
              options={TASK_STATUS_OPTIONS}
              disabled={!canChangeStatus}
              error={errors.status?.message}
              {...register('status')}
            />
            <div className="sm:col-span-2">
              <DatePicker
                label="Due date"
                value={dueDateValue ?? ''}
                onChange={(val) => setValue('dueDate', val, { shouldValidate: true, shouldDirty: true })}
                disabled={readOnly}
                error={errors.dueDate?.message}
              />
            </div>
          </div>
        </form>

        {isEditing && initialTask && (
          <div className="space-y-4 lg:col-span-5 lg:border-l lg:border-[var(--border-default)] lg:pl-6">
            <TaskTimerPanel
              taskId={initialTask.id}
              isDone={initialTask.status === TaskStatus.DONE}
              isBoardOwner={
                boards.find((b) => b.id === initialTask.boardId)?.role === BoardRole.OWNER
              }
            />
            <TaskCommentsPanel
              taskId={initialTask.id}
              isBoardOwner={
                boards.find((b) => b.id === initialTask.boardId)?.role === BoardRole.OWNER
              }
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
