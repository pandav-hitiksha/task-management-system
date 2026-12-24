import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { logger } from '../config/logger.js';
import { ErrorCode } from '../constants/enums.js';
import type { ApiError, FieldError } from '../types/api.types.js';
import { AppError } from '../utils/AppError.js';

interface MongoDuplicateError {
  code?: number;
  keyValue?: Record<string, unknown>;
}

function normalizeError(err: unknown): {
  statusCode: number;
  code: ErrorCode;
  message: string;
  details?: FieldError[];
} {
  if (err instanceof AppError) {
    return { statusCode: err.statusCode, code: err.code, message: err.message, details: err.details };
  }
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return {
        statusCode: 413,
        code: ErrorCode.PAYLOAD_TOO_LARGE,
        message: 'Image must be 2 MB or smaller',
      };
    }
    return {
      statusCode: 400,
      code: ErrorCode.BAD_REQUEST,
      message: err.message || 'Invalid file upload',
    };
  }
  if (err instanceof ZodError) {
    return {
      statusCode: 400,
      code: ErrorCode.VALIDATION_ERROR,
      message: 'Please fix the highlighted fields',
      details: err.issues.map((i) => ({ field: i.path.join('.') || 'input', message: i.message })),
    };
  }
  if (err instanceof mongoose.Error.ValidationError) {
    return {
      statusCode: 400,
      code: ErrorCode.VALIDATION_ERROR,
      message: 'Validation failed',
      details: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    };
  }
  if (err instanceof mongoose.Error.CastError) {
    return { statusCode: 400, code: ErrorCode.BAD_REQUEST, message: `Invalid ${err.path} value` };
  }
  const mongoErr = err as MongoDuplicateError;
  if (mongoErr && mongoErr.code === 11000) {
    const field = Object.keys(mongoErr.keyValue ?? {})[0] ?? 'field';
    return { statusCode: 409, code: ErrorCode.CONFLICT, message: `A record with this ${field} already exists` };
  }
  if (err instanceof SyntaxError && 'body' in err) {
    return { statusCode: 400, code: ErrorCode.BAD_REQUEST, message: 'Malformed JSON request body' };
  }
  return { statusCode: 500, code: ErrorCode.INTERNAL_ERROR, message: 'Something went wrong. Please try again later.' };
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response<ApiError>,
  _next: NextFunction,
): void {
  const normalized = normalizeError(err);
  const requestId = req.requestId ?? 'unknown';

  if (normalized.statusCode >= 500) {
    logger.error({ err, requestId, path: req.originalUrl }, 'Unhandled server error');
  } else {
    logger.warn({ code: normalized.code, statusCode: normalized.statusCode, requestId }, normalized.message);
  }

  res.status(normalized.statusCode).json({
    success: false,
    error: {
      code: normalized.code,
      message: normalized.message,
      ...(normalized.details ? { details: normalized.details } : {}),
      requestId,
    },
  });
}
