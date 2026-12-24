import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { deleteCommentController } from './comment.controller.js';
import { commentIdParamSchema } from './comment.schema.js';

const router = Router();

router.use(authenticate);
router.delete(
  '/:commentId',
  validate({ params: commentIdParamSchema }),
  asyncHandler(deleteCommentController),
);

export const commentsRouter = router;
