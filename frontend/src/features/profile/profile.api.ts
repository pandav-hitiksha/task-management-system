import { api } from '../../lib/api';
import type { ApiSuccess } from '../../types/api.types';
import type { AuthUser } from '../auth/auth.types';
import type { UpdateProfileFormValues } from './profile.schema';

export async function updateProfileApi(
  input: UpdateProfileFormValues,
): Promise<AuthUser> {
  const res = await api.patch<ApiSuccess<{ user: AuthUser }>>('/profile', input);
  return res.data.data.user;
}

export async function uploadAvatarApi(file: File): Promise<AuthUser> {
  const formData = new FormData();
  formData.append('avatar', file);
  const res = await api.post<ApiSuccess<{ user: AuthUser }>>(
    '/profile/avatar',
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return res.data.data.user;
}

export async function setPresetAvatarApi(avatarUrl: string): Promise<AuthUser> {
  const res = await api.patch<ApiSuccess<{ user: AuthUser }>>(
    '/profile/avatar/preset',
    { avatarUrl },
  );
  return res.data.data.user;
}

export async function removeAvatarApi(): Promise<AuthUser> {
  const res = await api.delete<ApiSuccess<{ user: AuthUser }>>('/profile/avatar');
  return res.data.data.user;
}

export async function changePasswordApi(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ user: AuthUser; accessToken: string; message: string }> {
  const res = await api.patch<
    ApiSuccess<{ user: AuthUser; accessToken: string; message: string }>
  >('/profile/password', input);
  return res.data.data;
}
