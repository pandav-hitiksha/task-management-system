import type { NextFunction, Request, RequestHandler, Response } from 'express';

// Forwards rejected async handlers into the centralized error middleware.
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
