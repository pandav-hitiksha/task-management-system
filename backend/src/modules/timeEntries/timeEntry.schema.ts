import { z } from 'zod';
import { objectIdSchema } from '../../utils/validators.js';

export const timeEntryIdParamSchema = z.object({
  entryId: objectIdSchema,
});

export const startTimerSchema = z.object({
  note: z.string().trim().max(240, 'Note must be under 240 characters').optional().default(''),
});

export const timeReportQuerySchema = z.object({
  boardId: objectIdSchema.optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format').optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format').optional(),
});

export const timeLogsQuerySchema = z.object({
  boardId: objectIdSchema.optional(),
  userId: objectIdSchema.optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format').optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format').optional(),
  limit: z.coerce.number().int().min(1).max(200).optional().default(100),
});

export type StartTimerInput = z.infer<typeof startTimerSchema>;
export type TimeReportQueryInput = z.infer<typeof timeReportQuerySchema>;
export type TimeLogsQueryInput = z.infer<typeof timeLogsQuerySchema>;
