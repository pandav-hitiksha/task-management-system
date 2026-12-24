import crypto from 'node:crypto';
import type { CookieOptions, Response } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { TEAM_ROLE_VALUES, TeamRole, TokenType } from '../../constants/enums.js';
import type { IUser } from '../../models/user.model.js';
import { AppError } from '../../utils/AppError.js';
import { generateOpaqueToken, hashToken } from '../../utils/crypto.js';
import { revokeAllUserTokens, saveRefreshToken } from './refreshToken.store.js';

export const REFRESH_COOKIE_NAME = 'cadence_refresh';

export interface AccessTokenPayload {
  sub: string;
  type: typeof TokenType.ACCESS;
  iat: number;
  exp: number;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  teamRole: TeamRole;
  avatarUrl: string | null;
  createdAt: string;
}

export function toSafeUser(user: IUser): SafeUser {
  const validRole = (TEAM_ROLE_VALUES as readonly number[]).includes(user.teamRole)
    ? user.teamRole
    : TeamRole.FULLSTACK_ENGINEER;
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    teamRole: validRole,
    avatarUrl: user.avatarUrl ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}

export function signAccessToken(userId: string): string {
  const options: SignOptions = {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign({ sub: userId, type: TokenType.ACCESS }, env.JWT_ACCESS_SECRET, options);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
    if (decoded.type !== TokenType.ACCESS || !decoded.sub) {
      throw AppError.unauthorized('Invalid access token');
    }
    return decoded;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw AppError.unauthorized('Access token is invalid or expired');
  }
}

export function getRefreshCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/v1/auth',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  };
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/v1/auth',
  });
}

export async function issueRefreshToken(
  userId: string,
  userAgent: string | null,
  familyId: string = crypto.randomUUID(),
): Promise<string> {
  const rawToken = generateOpaqueToken(48);
  const ttlSeconds = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60;

  await saveRefreshToken(
    hashToken(rawToken),
    {
      userId,
      familyId,
      userAgent: userAgent ? userAgent.slice(0, 255) : null,
      revoked: false,
      expiresAt: Date.now() + ttlSeconds * 1000,
    },
    ttlSeconds,
  );

  return rawToken;
}

export async function revokeAllUserRefreshTokens(userId: string): Promise<void> {
  await revokeAllUserTokens(userId);
}
