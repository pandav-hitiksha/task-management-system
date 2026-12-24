import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { getDashboardSummaryController } from './dashboard.controller.js';

const router = Router();

router.use(authenticate);
router.get('/summary', asyncHandler(getDashboardSummaryController));

export const dashboardRouter = router;
