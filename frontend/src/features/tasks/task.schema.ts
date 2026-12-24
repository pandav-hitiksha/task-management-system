import { z } from 'zod';
import {
  TASK_PRIORITY_VALUES,
  TASK_STATUS_VALUES,
  TaskPriority,
  TaskStatus,
} from '../../constants/enums';

export const taskFormSchema = z.object({
  boardId: z.string().min(1, 'Please choose a board'),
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
  priority: z.coerce
    .number()
    .refine((v): v is TaskPriority => (TASK_PRIORITY_VALUES as readonly number[]).includes(v))
    .default(TaskPriority.MEDIUM),
  status: z.coerce
    .number()
    .refine((v): v is TaskStatus => (TASK_STATUS_VALUES as readonly number[]).includes(v))
    .default(TaskStatus.TODO),
  dueDate: z.string().optional().default(''),
  assigneeIds: z.array(z.string()).max(25).optional().default([]),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;
