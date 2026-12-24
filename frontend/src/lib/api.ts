import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { AuthSessionData } from '../features/auth/auth.types';
import type { ApiError, ApiSuccess } from '../types/api.types';
import {
  PAYLOAD_ENCRYPTION_ENABLED,
  decryptPayload,
  encryptPayload,
  isEncryptedEnvelope,
} from './payloadCrypto';

export const API_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '/api/v1';

// Keep access token in memory only to reduce XSS exposure.
let accessToken: string | null = null;
let onAuthFailure: (() => void) | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAuthFailureHandler(handler: (() => void) | null): void {
  onAuthFailure = handler;
}

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  const shouldEncrypt =
    PAYLOAD_ENCRYPTION_ENABLED &&
    config.data !== undefined &&
    !(config.data instanceof FormData) &&
    !isEncryptedEnvelope(config.data);

  if (shouldEncrypt) {
    config.data = await encryptPayload(config.data);
  }
  return config;
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<AuthSessionData | null> | null = null;

// Single-flight refresh shared by app bootstrap and 401 interceptor so rotating cookies never collide.
export async function refreshSessionOnce(): Promise<AuthSessionData | null> {
  if (refreshPromise) return refreshPromise;

  const payload = PAYLOAD_ENCRYPTION_ENABLED ? await encryptPayload({}) : {};
  refreshPromise = axios
    .post<unknown>(`${API_URL}/auth/refresh`, payload, { withCredentials: true })
    .then(async (res) => {
      const body = isEncryptedEnvelope(res.data)
        ? await decryptPayload<ApiSuccess<AuthSessionData>>(res.data)
        : (res.data as ApiSuccess<AuthSessionData>);
      const session = body.data;
      setAccessToken(session.accessToken);
      return session;
    })
    .catch(() => {
      setAccessToken(null);
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

api.interceptors.response.use(
  async (response) => {
    if (isEncryptedEnvelope(response.data)) {
      response.data = await decryptPayload(response.data);
    }
    return response;
  },
  async (error: AxiosError) => {
    if (error.response && isEncryptedEnvelope(error.response.data)) {
      try {
        error.response.data = await decryptPayload(error.response.data);
      } catch {
        // Keep original envelope if decryption fails on malformed error payload.
      }
    }

    const original = error.config as RetryableConfig | undefined;
    const url = original?.url ?? '';
    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/signup') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/reset-password') ||
      url.includes('/auth/forgot-password');

    if (error.response?.status === 401 && original && !original._retry && !isAuthEndpoint) {
      original._retry = true;
      const session = await refreshSessionOnce();
      if (session?.accessToken) {
        original.headers.Authorization = `Bearer ${session.accessToken}`;
        return api(original);
      }
      onAuthFailure?.();
    }

    return Promise.reject(error);
  },
);

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as ApiError | undefined;
    if (data?.error?.message) return data.error.message;
    if (error.message === 'Network Error') {
      return 'Unable to reach the server. Please check your connection.';
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
