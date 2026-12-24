# Backend Middleware (`backend/src/middleware`)

## Purpose
Cross-cutting Express middleware executed around every route.

## Files
- `requestId.ts` — Adds correlation `requestId` to each request and response header.
- `payloadEncryption.ts` — Transparently decrypts encrypted `/api/v1` requests and encrypts outgoing JSON responses.
- `authenticate.ts` — Verifies Bearer JWT access token and checks `passwordChangedAt`.
- `validate.ts` — Runs Zod schemas on `body`, `query`, and `params`.
- `notFound.ts` — Turns unknown routes into typed `404 AppError`.
- `errorHandler.ts` — Normalizes errors into `{ success: false, error }` without leaking stacks.

## Flow
```text
Request -> requestId -> route -> authenticate (optional) -> validate -> handler -> errorHandler
```
