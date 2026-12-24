import { z } from 'zod';
import { BOARD_COLORS } from '../../constants/enums';

export const boardFormSchema = z.object({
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
  color: z.enum(BOARD_COLORS).default(BOARD_COLORS[0]),
});

export type BoardFormValues = z.infer<typeof boardFormSchema>;
