import { z } from 'zod';
import {
  DueDateFilter,
  TASK_PRIORITY_VALUES,
  TASK_STATUS_VALUES,
  TaskPriority,
  TaskStatus,
} from '../../constants/enums.js';
import { objectIdSchema } from '../../utils/validators.js';

const taskPrioritySchema = z
  .coerce
  .number()
  .int()
  .refine((v): v is TaskPriority => (TASK_PRIORITY_VALUES as readonly number[]).includes(v), {
    message: 'Invalid task priority code',
  });

const taskStatusSchema = z
  .coerce
  .number()
  .int()
  .refine((v): v is TaskStatus => (TASK_STATUS_VALUES as readonly number[]).includes(v), {
    message: 'Invalid task status code',
  });

const dueDateFilterValues = Object.values(DueDateFilter) as number[];

const dueDateFilterSchema = z
  .coerce
  .number()
  .int()
  .refine((v): v is DueDateFilter => dueDateFilterValues.includes(v), {
    message: 'Invalid due date filter code',
  });

const dueDateInputSchema = z
  .union([z.string().datetime({ offset: true }), z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    // Normalize YYYY-MM-DD strings to UTC noon to prevent timezone day shifts.
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return new Date(`${val}T12:00:00.000Z`);
    return new Date(val);
  });

export const taskIdParamSchema = z.object({
  taskId: objectIdSchema,
});

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Task title is required')
    .max(160, 'Title must be under 160 characters'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be under 2000 characters')
    .optional()
    .default(''),
  priority: taskPrioritySchema.optional().default(TaskPriority.MEDIUM),
  status: taskStatusSchema.optional().default(TaskStatus.TODO),
  dueDate: dueDateInputSchema,
  assigneeId: objectIdSchema.nullable().optional(),
  assigneeIds: z.array(objectIdSchema).max(25, 'Maximum 25 assignees per task').optional(),
});

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Task title cannot be empty')
      .max(160, 'Title must be under 160 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, 'Description must be under 2000 characters')
      .optional(),
    priority: taskPrioritySchema.optional(),
    status: taskStatusSchema.optional(),
    dueDate: dueDateInputSchema,
    assigneeId: objectIdSchema.nullable().optional(),
    assigneeIds: z.array(objectIdSchema).max(25, 'Maximum 25 assignees per task').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const moveTaskSchema = z.object({
  targetBoardId: objectIdSchema,
  beforeTaskId: objectIdSchema.nullable().optional(),
  afterTaskId: objectIdSchema.nullable().optional(),
  status: taskStatusSchema.optional(),
});

export const taskQuerySchema = z.object({
  boardId: objectIdSchema.optional(),
  search: z.string().trim().max(100).optional(),
  priority: taskPrioritySchema.optional(),
  status: taskStatusSchema.optional(),
  dueDate: dueDateFilterSchema.optional(),
  assigneeId: z.union([objectIdSchema, z.literal('unassigned')]).optional(),
});

export const bulkUpdateTasksSchema = z
  .object({
    taskIds: z
      .array(objectIdSchema)
      .min(1, 'Select at least one task')
      .max(100, 'Cannot update more than 100 tasks at once'),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
  })
  .refine((data) => data.status !== undefined || data.priority !== undefined, {
    message: 'Provide status or priority to update',
  });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
export type BulkUpdateTasksInput = z.infer<typeof bulkUpdateTasksSchema>;
export type TaskQueryInput = z.infer<typeof taskQuerySchema>;
