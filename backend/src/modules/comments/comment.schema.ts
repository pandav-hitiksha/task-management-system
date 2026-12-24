import { z } from 'zod';
import { objectIdSchema } from '../../utils/validators.js';

export const commentIdParamSchema = z.object({
  commentId: objectIdSchema,
});

export const createCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(1500, 'Comment must be under 1500 characters'),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
