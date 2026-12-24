# Frontend Lib (`frontend/src/lib`)

## Purpose
Core configured client libraries shared across features.

## Files
- `cn.ts` — Merges Tailwind classes safely with `clsx` and `tailwind-merge`.
- `payloadCrypto.ts` — Web Crypto AES-256-GCM encrypt/decrypt helpers matching the backend envelope format.
- `api.ts` — Axios instance with in-memory Bearer token, transparent request/response encryption, single-flight refresh queue, and error parser.

## Flow
```text
Feature -> api.ts (encrypt + Bearer) -> backend /api/v1 -> api.ts (decrypt) -> typed data or error message
```
