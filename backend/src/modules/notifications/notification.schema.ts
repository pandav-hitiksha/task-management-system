import { z } from 'zod';
import { objectIdSchema } from '../../utils/validators.js';

export const notificationIdParamSchema = z.object({
  notificationId: objectIdSchema,
});

export const notificationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export type NotificationQueryInput = z.infer<typeof notificationQuerySchema>;
