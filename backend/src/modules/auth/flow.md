# Auth Module (`backend/src/modules/auth`)

## Purpose
Handles signup, login, Redis-backed rotated refresh cookies (`2d`), stateless access JWTs (`1d`), logout, current user, and forgot/reset password.

## Files
- `auth.schema.ts` — Zod validation schemas for all auth endpoints.
- `refreshToken.store.ts` — Redis store (`auth:rt:*`) with `EX remainingSeconds` rotation (Redis 5+ compatible), family reuse detection, and user-wide revocation (in-memory fallback inside tests).
- `token.helper.ts` — Access JWT signing/verification (`1d`), cookie helpers (`2d`), and refresh token issuing.
- `auth.service.ts` — Core auth business logic (duplicate check, bcrypt compare, rotation/reuse detection, reset flow).
- `auth.controller.ts` — Thin HTTP layer mapping service results to cookies and standard responses.
- `auth.routes.ts` — Express routes mounted at `/api/v1/auth` with rate limiting and validation.
- `auth.test.ts` — Integration tests covering auth lifecycle, weak passwords, token reuse, and password reset.

## Flow
```text
POST /auth/* -> authLimiter -> validate -> controller -> auth.service -> Mongo (User/Reset) + Redis (Refresh) -> JSON + Cookie
GET /auth/me -> authenticate (JWT) -> controller -> auth.service -> SafeUser JSON
```
