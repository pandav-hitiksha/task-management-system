import { UserModel } from '../../models/user.model.js';
import { AppError } from '../../utils/AppError.js';
import { comparePassword, hashPassword } from '../../utils/crypto.js';
import {
  issueRefreshToken,
  revokeAllUserRefreshTokens,
  signAccessToken,
  toSafeUser,
  type SafeUser,
} from '../auth/token.helper.js';
import { deleteAvatarFile, saveAvatarBuffer } from './avatarUpload.middleware.js';
import type {
  ChangePasswordInput,
  SetPresetAvatarInput,
  UpdateProfileInput,
} from './profile.schema.js';

export async function getProfile(userId: string): Promise<SafeUser> {
  const user = await UserModel.findById(userId);
  if (!user) throw AppError.notFound('User not found');
  return toSafeUser(user);
}

export async function updateProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<SafeUser> {
  const patch: Record<string, unknown> = { name: input.name };
  if (input.teamRole !== undefined) {
    patch.teamRole = input.teamRole;
  }
  const user = await UserModel.findByIdAndUpdate(
    userId,
    { $set: patch },
    { new: true, runValidators: true },
  );
  if (!user) throw AppError.notFound('User not found');
  return toSafeUser(user);
}

export async function updateAvatar(
  userId: string,
  file: Express.Multer.File | undefined,
): Promise<SafeUser> {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw AppError.badRequest('Please select an image file to upload');
  }

  const user = await UserModel.findById(userId).select('+avatarPublicId');
  if (!user) throw AppError.notFound('User not found');

  const saved = await saveAvatarBuffer(file.buffer);
  const previousPublicId = user.avatarPublicId;

  user.avatarUrl = saved.publicUrl;
  user.avatarPublicId = saved.filename;
  await user.save();

  // Clean up old avatar file after DB commit succeeds.
  if (previousPublicId && previousPublicId !== saved.filename) {
    await deleteAvatarFile(previousPublicId);
  }

  return toSafeUser(user);
}

export async function setPresetAvatar(
  userId: string,
  input: SetPresetAvatarInput,
): Promise<SafeUser> {
  const user = await UserModel.findById(userId).select('+avatarPublicId');
  if (!user) throw AppError.notFound('User not found');

  const previousPublicId = user.avatarPublicId;
  user.avatarUrl = input.avatarUrl;
  user.avatarPublicId = null;
  await user.save();

  if (previousPublicId) {
    await deleteAvatarFile(previousPublicId);
  }

  return toSafeUser(user);
}

export async function removeAvatar(userId: string): Promise<SafeUser> {
  const user = await UserModel.findById(userId).select('+avatarPublicId');
  if (!user) throw AppError.notFound('User not found');

  const previousPublicId = user.avatarPublicId;
  user.avatarUrl = null;
  user.avatarPublicId = null;
  await user.save();

  await deleteAvatarFile(previousPublicId);
  return toSafeUser(user);
}

export async function changePassword(
  userId: string,
  input: ChangePasswordInput,
  userAgent: string | null,
): Promise<{ user: SafeUser; accessToken: string; refreshToken: string }> {
  const user = await UserModel.findById(userId).select('+passwordHash');
  if (!user) throw AppError.notFound('User not found');

  const isMatch = await comparePassword(input.currentPassword, user.passwordHash);
  if (!isMatch) {
    throw AppError.unauthorized('Current password is incorrect');
  }

  user.passwordHash = await hashPassword(input.newPassword);
  user.passwordChangedAt = new Date();
  await user.save();

  // Revoke all existing sessions, then rotate a fresh session for this device.
  await revokeAllUserRefreshTokens(userId);
  const accessToken = signAccessToken(userId);
  const refreshToken = await issueRefreshToken(userId, userAgent);

  return { user: toSafeUser(user), accessToken, refreshToken };
}
