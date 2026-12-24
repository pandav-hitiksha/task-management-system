import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export interface PasswordResetEmailPayload {
  to: string;
  name: string;
  resetUrl: string;
}

// Pluggable email sender; logs reset links in dev until SMTP/Resend is wired in deployment.
export async function sendPasswordResetEmail(
  payload: PasswordResetEmailPayload,
): Promise<void> {
  if (env.isTest) return;

  logger.info(
    { to: payload.to, resetUrl: payload.resetUrl },
    `Password reset link generated for ${payload.name}`,
  );
}
