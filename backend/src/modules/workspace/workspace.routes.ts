import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  getWorkspaceActivityController,
  getWorkspaceTeamController,
} from './workspace.controller.js';
import { activityQuerySchema } from './workspace.schema.js';

const router = Router();

router.use(authenticate);
router.get('/team', asyncHandler(getWorkspaceTeamController));
router.get(
  '/activity',
  validate({ query: activityQuerySchema }),
  asyncHandler(getWorkspaceActivityController),
);

export const workspaceRouter = router;
