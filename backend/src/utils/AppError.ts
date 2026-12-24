import { ErrorCode } from '../constants/enums.js';
import type { FieldError } from '../types/api.types.js';

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details?: FieldError[];
  readonly isOperational = true;

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: FieldError[],
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message: string, details?: FieldError[]) {
    return new AppError(400, ErrorCode.BAD_REQUEST, message, details);
  }

  static validation(message = 'Validation failed', details?: FieldError[]) {
    return new AppError(400, ErrorCode.VALIDATION_ERROR, message, details);
  }

  static unauthorized(message = 'Authentication required') {
    return new AppError(401, ErrorCode.UNAUTHORIZED, message);
  }

  static forbidden(message = 'You do not have permission to perform this action') {
    return new AppError(403, ErrorCode.FORBIDDEN, message);
  }

  static notFound(message = 'Resource not found') {
    return new AppError(404, ErrorCode.NOT_FOUND, message);
  }

  static conflict(message: string) {
    return new AppError(409, ErrorCode.CONFLICT, message);
  }

  static tooLarge(message = 'Payload is too large') {
    return new AppError(413, ErrorCode.PAYLOAD_TOO_LARGE, message);
  }
}
