import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  listNotificationsController,
  markAllNotificationsReadController,
  markNotificationReadController,
} from './notification.controller.js';
import {
  notificationIdParamSchema,
  notificationQuerySchema,
} from './notification.schema.js';

const router = Router();

router.use(authenticate);
router.get(
  '/',
  validate({ query: notificationQuerySchema }),
  asyncHandler(listNotificationsController),
);
router.patch('/read-all', asyncHandler(markAllNotificationsReadController));
router.patch(
  '/:notificationId/read',
  validate({ params: notificationIdParamSchema }),
  asyncHandler(markNotificationReadController),
);

export const notificationsRouter = router;
