import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import {
  REFRESH_COOKIE_NAME,
  getRefreshCookieOptions,
} from '../auth/token.helper.js';
import {
  changePassword,
  getProfile,
  removeAvatar,
  setPresetAvatar,
  updateAvatar,
  updateProfile,
} from './profile.service.js';

export async function getProfileController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const user = await getProfile(req.userId);
  sendSuccess(res, { user });
}

export async function updateProfileController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const user = await updateProfile(req.userId, req.body);
  sendSuccess(res, { user });
}

export async function uploadAvatarController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const user = await updateAvatar(req.userId, req.file);
  sendSuccess(res, { user });
}

export async function setPresetAvatarController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const user = await setPresetAvatar(req.userId, req.body);
  sendSuccess(res, { user });
}

export async function removeAvatarController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const user = await removeAvatar(req.userId);
  sendSuccess(res, { user });
}

export async function changePasswordController(req: Request, res: Response) {
  if (!req.userId) throw AppError.unauthorized();
  const result = await changePassword(
    req.userId,
    req.body,
    req.header('user-agent') ?? null,
  );
  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
  sendSuccess(res, {
    user: result.user,
    accessToken: result.accessToken,
    message: 'Password updated successfully. Other sessions have been signed out.',
  });
}
