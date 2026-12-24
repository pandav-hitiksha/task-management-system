import { z } from 'zod';
import { objectIdSchema } from '../../utils/validators.js';

const ymdSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format');

export const reportQuerySchema = z.object({
  boardId: objectIdSchema.optional(),
  from: ymdSchema.optional(),
  to: ymdSchema.optional(),
});

export type ReportQueryInput = z.infer<typeof reportQuerySchema>;
