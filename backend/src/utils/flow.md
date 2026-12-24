# Backend Utils (`backend/src/utils`)

## Purpose
Small, reusable helpers shared across backend modules.

## Files
- `AppError.ts` — Typed operational errors mapped to `ErrorCode`.
- `asyncHandler.ts` — Wraps async route handlers to forward errors cleanly.
- `crypto.ts` — `bcryptjs` password hashing and SHA-256 opaque token helpers.
- `email.ts` — Pluggable email sender (logs clickable reset URLs in dev).
- `payloadCrypto.ts` — AES-256-GCM encrypt/decrypt helpers for API payload envelopes.
- `payloadCrypto.test.ts` — Round-trip, unique-IV, and tamper-detection tests.
- `response.ts` — Sends standardized `{ success: true, data, meta? }` payloads.
- `permissions.ts` — Numeric RBAC checks (`role >= requiredRole`) and cross-board move check.
- `validators.ts` — Common Zod primitives (`objectIdSchema`, `emailSchema`, `passwordSchema`, `nameSchema`).

## Flow
```text
Controller -> asyncHandler -> validators / permissions / crypto / email -> sendSuccess OR AppError
```
