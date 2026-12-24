import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  inviteMemberController,
  listMembersController,
  removeMemberController,
  updateMemberRoleController,
} from '../members/member.controller.js';
import {
  inviteMemberSchema,
  memberUserParamSchema,
  updateMemberRoleSchema,
} from '../members/member.schema.js';
import {
  createTaskController,
  listTasksController,
} from '../tasks/task.controller.js';
import { createTaskSchema, taskQuerySchema } from '../tasks/task.schema.js';
import {
  createBoardController,
  deleteBoardController,
  getBoardController,
  listBoardsController,
  updateBoardController,
} from './board.controller.js';
import {
  boardIdParamSchema,
  createBoardSchema,
  updateBoardSchema,
} from './board.schema.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(listBoardsController));
router.post('/', validate({ body: createBoardSchema }), asyncHandler(createBoardController));
router.get(
  '/:boardId',
  validate({ params: boardIdParamSchema }),
  asyncHandler(getBoardController),
);
router.patch(
  '/:boardId',
  validate({ params: boardIdParamSchema, body: updateBoardSchema }),
  asyncHandler(updateBoardController),
);
router.delete(
  '/:boardId',
  validate({ params: boardIdParamSchema }),
  asyncHandler(deleteBoardController),
);
router.get(
  '/:boardId/tasks',
  validate({ params: boardIdParamSchema, query: taskQuerySchema }),
  asyncHandler(listTasksController),
);
router.post(
  '/:boardId/tasks',
  validate({ params: boardIdParamSchema, body: createTaskSchema }),
  asyncHandler(createTaskController),
);
router.get(
  '/:boardId/members',
  validate({ params: boardIdParamSchema }),
  asyncHandler(listMembersController),
);
router.post(
  '/:boardId/members',
  validate({ params: boardIdParamSchema, body: inviteMemberSchema }),
  asyncHandler(inviteMemberController),
);
router.patch(
  '/:boardId/members/:userId',
  validate({ params: memberUserParamSchema, body: updateMemberRoleSchema }),
  asyncHandler(updateMemberRoleController),
);
router.delete(
  '/:boardId/members/:userId',
  validate({ params: memberUserParamSchema }),
  asyncHandler(removeMemberController),
);

export const boardsRouter = router;
