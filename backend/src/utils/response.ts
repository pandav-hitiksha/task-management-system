import type { Response } from 'express';
import type { ApiMeta, ApiSuccess } from '../types/api.types.js';

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
  meta?: ApiMeta,
): Response<ApiSuccess<T>> {
  const payload: ApiSuccess<T> = meta
    ? { success: true, data, meta }
    : { success: true, data };
  return res.status(statusCode).json(payload);
}
