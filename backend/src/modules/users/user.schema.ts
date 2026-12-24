import { z } from 'zod';
import { objectIdSchema } from '../../utils/validators.js';

export const searchUsersQuerySchema = z.object({
  q: z.string().trim().max(100).optional().default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(30).default(10),
  excludeBoardId: objectIdSchema.optional(),
});

export type SearchUsersQuery = z.infer<typeof searchUsersQuerySchema>;
