import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { getTimeReportController } from '../timeEntries/timeEntry.controller.js';
import { timeReportQuerySchema } from '../timeEntries/timeEntry.schema.js';
import { getAnalyticsReportController } from './report.controller.js';
import { reportQuerySchema } from './report.schema.js';

const router = Router();

router.use(authenticate);
router.get(
  '/analytics',
  validate({ query: reportQuerySchema }),
  asyncHandler(getAnalyticsReportController),
);
router.get(
  '/time',
  validate({ query: timeReportQuerySchema }),
  asyncHandler(getTimeReportController),
);

export const reportsRouter = router;
