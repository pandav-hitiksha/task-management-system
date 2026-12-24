import { env } from '../../config/env.js';
import { DEFAULT_AVATAR_URL } from '../../constants/enums.js';
import { PasswordResetTokenModel } from '../../models/passwordResetToken.model.js';
import { UserModel } from '../../models/user.model.js';
import { AppError } from '../../utils/AppError.js';
import {
  comparePassword,
  generateOpaqueToken,
  hashPassword,
  hashToken,
} from '../../utils/crypto.js';
import { sendPasswordResetEmail } from '../../utils/email.js';
import type {
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
  SignupInput,
} from './auth.schema.js';
import {
  deleteRefreshToken,
  getRefreshToken,
  markRefreshTokenRevoked,
  revokeTokenFamily,
} from './refreshToken.store.js';
import {
  issueRefreshToken,
  revokeAllUserRefreshTokens,
  signAccessToken,
  toSafeUser,
  type SafeUser,
} from './token.helper.js';

export interface AuthSessionResult {
  user: SafeUser;
  accessToken: string;
  refreshToken: string;
}

export async function signupUser(
  input: SignupInput,
  userAgent: string | null,
): Promise<AuthSessionResult> {
  const existing = await UserModel.findOne({ email: input.email }).lean();
  if (existing) {
    throw AppError.conflict('An account with this email already exists');
  }

  const passwordHash = await hashPassword(input.password);
  const user = await UserModel.create({
    name: input.name,
    email: input.email,
    passwordHash,
    avatarUrl: DEFAULT_AVATAR_URL,
  });

  const accessToken = signAccessToken(user._id.toString());
  const refreshToken = await issueRefreshToken(user._id.toString(), userAgent);
  return { user: toSafeUser(user), accessToken, refreshToken };
}

export async function loginUser(
  input: LoginInput,
  userAgent: string | null,
): Promise<AuthSessionResult> {
  const user = await UserModel.findOne({ email: input.email }).select('+passwordHash');
  if (!user) {
    throw AppError.unauthorized('Invalid email or password');
  }

  const isMatch = await comparePassword(input.password, user.passwordHash);
  if (!isMatch) {
    throw AppError.unauthorized('Invalid email or password');
  }

  const accessToken = signAccessToken(user._id.toString());
  const refreshToken = await issueRefreshToken(user._id.toString(), userAgent);
  return { user: toSafeUser(user), accessToken, refreshToken };
}

export async function refreshSession(
  rawToken: string | undefined,
  userAgent: string | null,
): Promise<AuthSessionResult> {
  if (!rawToken) {
    throw AppError.unauthorized('Session expired. Please sign in again.');
  }

  const tokenHash = hashToken(rawToken);
  const stored = await getRefreshToken(tokenHash);

  if (!stored) {
    throw AppError.unauthorized('Invalid session. Please sign in again.');
  }

  // Reuse of a revoked token signals theft — revoke the entire session family in Redis.
  if (stored.revoked) {
    await revokeTokenFamily(stored.familyId);
    throw AppError.unauthorized('Session revoked. Please sign in again.');
  }

  if (stored.expiresAt <= Date.now()) {
    await deleteRefreshToken(tokenHash);
    throw AppError.unauthorized('Session expired. Please sign in again.');
  }

  const user = await UserModel.findById(stored.userId);
  if (!user) {
    await revokeTokenFamily(stored.familyId);
    throw AppError.unauthorized('Account no longer exists.');
  }

  await markRefreshTokenRevoked(tokenHash, stored);

  const accessToken = signAccessToken(user._id.toString());
  const refreshToken = await issueRefreshToken(
    user._id.toString(),
    userAgent,
    stored.familyId,
  );
  return { user: toSafeUser(user), accessToken, refreshToken };
}

export async function logoutSession(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  await deleteRefreshToken(hashToken(rawToken));
}

export async function getCurrentUser(userId: string): Promise<SafeUser> {
  const user = await UserModel.findById(userId);
  if (!user) {
    throw AppError.unauthorized('Account no longer exists.');
  }
  return toSafeUser(user);
}

export async function requestPasswordReset(input: ForgotPasswordInput): Promise<void> {
  const user = await UserModel.findOne({ email: input.email });
  // Return silently when email is absent to prevent account enumeration.
  if (!user) return;

  await PasswordResetTokenModel.updateMany(
    { userId: user._id, usedAt: null },
    { $set: { usedAt: new Date() } },
  );

  const rawToken = generateOpaqueToken(32);
  const expiresAt = new Date(Date.now() + env.RESET_TOKEN_TTL_MINUTES * 60 * 1000);

  await PasswordResetTokenModel.create({
    userId: user._id,
    tokenHash: hashToken(rawToken),
    expiresAt,
  });

  const primaryOrigin = env.clientOrigins[0] ?? 'http://localhost:5173';
  const resetUrl = `${primaryOrigin}/reset-password?token=${encodeURIComponent(rawToken)}`;
  await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
}

export async function resetPasswordWithToken(input: ResetPasswordInput): Promise<void> {
  const record = await PasswordResetTokenModel.findOne({
    tokenHash: hashToken(input.token),
  });

  if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
    throw AppError.badRequest('This password reset link is invalid or has expired.');
  }

  const user = await UserModel.findById(record.userId).select('+passwordHash');
  if (!user) {
    throw AppError.badRequest('This password reset link is invalid or has expired.');
  }

  user.passwordHash = await hashPassword(input.password);
  user.passwordChangedAt = new Date();
  await user.save();

  record.usedAt = new Date();
  await record.save();

  await revokeAllUserRefreshTokens(user._id.toString());
}
