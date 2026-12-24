import type { NextFunction, Request, Response } from 'express';
import { UserModel } from '../models/user.model.js';
import { verifyAccessToken } from '../modules/auth/token.helper.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.header('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw AppError.unauthorized('Authentication required');
    }

    const token = authHeader.slice(7).trim();
    const payload = verifyAccessToken(token);

    const user = await UserModel.findById(payload.sub).select('passwordChangedAt').lean();
    if (!user) {
      throw AppError.unauthorized('Account no longer exists');
    }

    // Reject tokens issued before the user's latest password change.
    if (user.passwordChangedAt) {
      const changedAtSec = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (payload.iat < changedAtSec) {
        throw AppError.unauthorized('Password was changed. Please sign in again.');
      }
    }

    req.userId = payload.sub;
    next();
  },
);
