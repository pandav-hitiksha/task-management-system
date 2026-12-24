import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import {
  getCurrentUser,
  loginUser,
  logoutSession,
  refreshSession,
  requestPasswordReset,
  resetPasswordWithToken,
  signupUser,
} from './auth.service.js';
import {
  REFRESH_COOKIE_NAME,
  clearRefreshCookie,
  getRefreshCookieOptions,
} from './token.helper.js';

function getUserAgent(req: Request): string | null {
  return req.header('user-agent') ?? null;
}

export async function signupController(req: Request, res: Response) {
  const result = await signupUser(req.body, getUserAgent(req));
  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
  sendSuccess(res, { user: result.user, accessToken: result.accessToken }, 201);
}

export async function loginController(req: Request, res: Response) {
  const result = await loginUser(req.body, getUserAgent(req));
  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
  sendSuccess(res, { user: result.user, accessToken: result.accessToken });
}

export async function refreshController(req: Request, res: Response) {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  try {
    const result = await refreshSession(rawToken, getUserAgent(req));
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
    sendSuccess(res, { user: result.user, accessToken: result.accessToken });
  } catch (err) {
    if (err instanceof AppError && err.statusCode === 401) {
      clearRefreshCookie(res);
    }
    throw err;
  }
}

export async function logoutController(req: Request, res: Response) {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  await logoutSession(rawToken);
  clearRefreshCookie(res);
  sendSuccess(res, { message: 'Signed out successfully' });
}

export async function meController(req: Request, res: Response) {
  if (!req.userId) {
    throw AppError.unauthorized();
  }
  const user = await getCurrentUser(req.userId);
  sendSuccess(res, { user });
}

export async function forgotPasswordController(req: Request, res: Response) {
  await requestPasswordReset(req.body);
  sendSuccess(res, {
    message: 'If an account exists with that email, a reset link has been sent.',
  });
}

export async function resetPasswordController(req: Request, res: Response) {
  await resetPasswordWithToken(req.body);
  clearRefreshCookie(res);
  sendSuccess(res, { message: 'Password updated. You can now sign in.' });
}
