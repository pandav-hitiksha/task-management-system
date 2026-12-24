import type { ErrorCode } from '../constants/enums.js';

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorBody {
  code: ErrorCode;
  message: string;
  details?: FieldError[];
  requestId: string;
}

export interface ApiError {
  success: false;
  error: ApiErrorBody;
}

export interface HealthStatus {
  status: 'ok' | 'degraded';
  uptime: number;
  timestamp: string;
  database?: 'connected' | 'disconnected';
  redis?: 'connected' | 'disconnected';
}
