import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { AnyZodObject, ZodSchema } from 'zod';
import { AppError } from '../utils/AppError.js';

interface ValidationTarget {
  body?: ZodSchema;
  query?: AnyZodObject | ZodSchema;
  params?: AnyZodObject | ZodSchema;
}

export function validate(target: ValidationTarget): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const details: { field: string; message: string }[] = [];

    for (const part of ['body', 'query', 'params'] as const) {
      const schema = target[part];
      if (!schema) continue;

      const parsed = schema.safeParse(req[part]);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          details.push({ field: issue.path.join('.') || part, message: issue.message });
        }
      } else {
        req[part] = parsed.data;
      }
    }

    if (details.length > 0) {
      next(AppError.validation('Please fix the highlighted fields', details));
      return;
    }
    next();
  };
}
