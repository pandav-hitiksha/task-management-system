import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  deleteTimeEntryController,
  listActiveTimersController,
  listTimesheetEntriesController,
} from './timeEntry.controller.js';
import { timeEntryIdParamSchema, timeLogsQuerySchema } from './timeEntry.schema.js';

const router = Router();

router.use(authenticate);
router.get(
  '/',
  validate({ query: timeLogsQuerySchema }),
  asyncHandler(listTimesheetEntriesController),
);
router.get('/active', asyncHandler(listActiveTimersController));
router.delete(
  '/:entryId',
  validate({ params: timeEntryIdParamSchema }),
  asyncHandler(deleteTimeEntryController),
);

export const timeEntriesRouter = router;
