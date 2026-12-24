import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { searchUsersController } from './user.controller.js';
import { searchUsersQuerySchema } from './user.schema.js';

const router = Router();

router.use(authenticate);
router.get('/search', validate({ query: searchUsersQuerySchema }), asyncHandler(searchUsersController));

export const usersRouter = router;
