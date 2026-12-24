import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createCommentController,
  listCommentsController,
} from '../comments/comment.controller.js';
import { createCommentSchema } from '../comments/comment.schema.js';
import {
  listTaskTimeEntriesController,
  startTaskTimerController,
  stopTaskTimerController,
} from '../timeEntries/timeEntry.controller.js';
import { startTimerSchema } from '../timeEntries/timeEntry.schema.js';
import {
  bulkUpdateTasksController,
  deleteTaskController,
  getTaskController,
  listTasksController,
  moveTaskController,
  updateTaskController,
} from './task.controller.js';
import {
  bulkUpdateTasksSchema,
  moveTaskSchema,
  taskIdParamSchema,
  taskQuerySchema,
  updateTaskSchema,
} from './task.schema.js';

const router = Router();

router.use(authenticate);

router.get('/', validate({ query: taskQuerySchema }), asyncHandler(listTasksController));
// Keep /bulk before /:taskId so Express does not treat "bulk" as a taskId param.
router.patch(
  '/bulk',
  validate({ body: bulkUpdateTasksSchema }),
  asyncHandler(bulkUpdateTasksController),
);
router.get('/:taskId', validate({ params: taskIdParamSchema }), asyncHandler(getTaskController));
router.patch(
  '/:taskId',
  validate({ params: taskIdParamSchema, body: updateTaskSchema }),
  asyncHandler(updateTaskController),
);
router.delete(
  '/:taskId',
  validate({ params: taskIdParamSchema }),
  asyncHandler(deleteTaskController),
);
router.patch(
  '/:taskId/move',
  validate({ params: taskIdParamSchema, body: moveTaskSchema }),
  asyncHandler(moveTaskController),
);
router.get(
  '/:taskId/comments',
  validate({ params: taskIdParamSchema }),
  asyncHandler(listCommentsController),
);
router.post(
  '/:taskId/comments',
  validate({ params: taskIdParamSchema, body: createCommentSchema }),
  asyncHandler(createCommentController),
);
router.get(
  '/:taskId/time-entries',
  validate({ params: taskIdParamSchema }),
  asyncHandler(listTaskTimeEntriesController),
);
router.post(
  '/:taskId/timer/start',
  validate({ params: taskIdParamSchema, body: startTimerSchema }),
  asyncHandler(startTaskTimerController),
);
router.post(
  '/:taskId/timer/stop',
  validate({ params: taskIdParamSchema }),
  asyncHandler(stopTaskTimerController),
);

export const tasksRouter = router;
