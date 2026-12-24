# Backend Routes (`backend/src/routes`)

## Purpose
Top-level route wiring for health probes and `/api/v1` feature modules.

## Files
- `health.routes.ts` — `GET /health` (liveness) and `GET /ready` (MongoDB readiness).
- `index.ts` — Central mount point (`/api/v1/auth`, `/api/v1/profile`, `/api/v1/users`, `/api/v1/boards`, `/api/v1/tasks`, `/api/v1/dashboard`, `/api/v1/reports`).
- `health.test.ts` — Smoke tests for `/health` and the 404 error envelope.

## Flow
```text
app.ts -> healthRouter (/health, /ready) & apiRouter (/api/v1/auth/*)
```
