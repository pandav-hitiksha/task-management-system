import { z } from 'zod';
import { objectIdSchema } from '../../utils/validators.js';

export const activityQuerySchema = z.object({
  boardId: objectIdSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(40),
});

export type ActivityQueryInput = z.infer<typeof activityQuerySchema>;
