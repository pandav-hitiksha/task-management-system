import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import {
  decryptPayload,
  encryptPayload,
  isEncryptedEnvelope,
} from '../utils/payloadCrypto.js';

// Transparently decrypts encrypted request bodies and encrypts outgoing JSON responses.
export function payloadEncryptionMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!env.PAYLOAD_ENCRYPTION_ENABLED || env.isTest) {
    next();
    return;
  }

  // Decrypt incoming request payload when client sends an encrypted envelope.
  if (isEncryptedEnvelope(req.body)) {
    try {
      req.body = decryptPayload(req.body);
    } catch {
      next(AppError.badRequest('Unable to decrypt request payload'));
      return;
    }
  }

  const originalJson = res.json.bind(res);
  res.json = (body: unknown) => {
    if (body === undefined || isEncryptedEnvelope(body)) {
      return originalJson(body);
    }
    return originalJson(encryptPayload(body));
  };

  next();
}
