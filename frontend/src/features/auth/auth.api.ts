import { api } from '../../lib/api';
import type { ApiSuccess } from '../../types/api.types';
import type { LoginFormValues, SignupFormValues } from './auth.schema';
import type { AuthSessionData, AuthUser } from './auth.types';

export async function signupApi(input: SignupFormValues): Promise<AuthSessionData> {
  const res = await api.post<ApiSuccess<AuthSessionData>>('/auth/signup', input);
  return res.data.data;
}

export async function loginApi(input: LoginFormValues): Promise<AuthSessionData> {
  const res = await api.post<ApiSuccess<AuthSessionData>>('/auth/login', input);
  return res.data.data;
}

export async function logoutApi(): Promise<void> {
  await api.post('/auth/logout', {});
}

export async function meApi(): Promise<AuthUser> {
  const res = await api.get<ApiSuccess<{ user: AuthUser }>>('/auth/me');
  return res.data.data.user;
}

export async function forgotPasswordApi(email: string): Promise<string> {
  const res = await api.post<ApiSuccess<{ message: string }>>('/auth/forgot-password', {
    email,
  });
  return res.data.data.message;
}

export async function resetPasswordApi(token: string, password: string): Promise<string> {
  const res = await api.post<ApiSuccess<{ message: string }>>('/auth/reset-password', {
    token,
    password,
  });
  return res.data.data.message;
}
