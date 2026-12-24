import { z } from 'zod';
import { BOARD_COLORS } from '../../constants/enums.js';
import { objectIdSchema } from '../../utils/validators.js';

const boardColorSchema = z.enum(BOARD_COLORS);

export const boardIdParamSchema = z.object({
  boardId: objectIdSchema,
});

export const createBoardSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Board name is required')
    .max(80, 'Board name must be under 80 characters'),
  description: z
    .string()
    .trim()
    .max(400, 'Description must be under 400 characters')
    .optional()
    .default(''),
  color: boardColorSchema.optional().default(BOARD_COLORS[0]),
});

export const updateBoardSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Board name cannot be empty')
      .max(80, 'Board name must be under 80 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(400, 'Description must be under 400 characters')
      .optional(),
    color: boardColorSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export type CreateBoardInput = z.infer<typeof createBoardSchema>;
export type UpdateBoardInput = z.infer<typeof updateBoardSchema>;
