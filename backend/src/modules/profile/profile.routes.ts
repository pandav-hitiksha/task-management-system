import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { avatarUploadMiddleware } from './avatarUpload.middleware.js';
import {
  changePasswordController,
  getProfileController,
  removeAvatarController,
  setPresetAvatarController,
  updateProfileController,
  uploadAvatarController,
} from './profile.controller.js';
import {
  changePasswordSchema,
  setPresetAvatarSchema,
  updateProfileSchema,
} from './profile.schema.js';

const router = Router();

router.use(authenticate);
router.get('/', asyncHandler(getProfileController));
router.patch('/', validate({ body: updateProfileSchema }), asyncHandler(updateProfileController));
router.post('/avatar', avatarUploadMiddleware, asyncHandler(uploadAvatarController));
router.patch(
  '/avatar/preset',
  validate({ body: setPresetAvatarSchema }),
  asyncHandler(setPresetAvatarController),
);
router.delete('/avatar', asyncHandler(removeAvatarController));
router.patch(
  '/password',
  validate({ body: changePasswordSchema }),
  asyncHandler(changePasswordController),
);

export const profileRouter = router;
