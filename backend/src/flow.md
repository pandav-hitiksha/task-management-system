# Backend Source (`backend/src`)

## Purpose
Root of the standalone Cadence Express + TypeScript + MongoDB + Redis backend.

## Structure
- `server.ts` — Connects MongoDB & Redis, boots HTTP server, handles graceful shutdown.
- `app.ts` — Express middleware pipeline, routes, and centralized error handler.
- `config/` — Env validation, MongoDB, Redis, and Pino logger.
- `constants/` — Numeric enums (`BoardRole`, `TaskPriority`, `TaskStatus`, `DueDateFilter`, `TokenType`) and lookup maps.
- `middleware/` — Request ID, JWT `authenticate`, Zod `validate`, 404, and `errorHandler`.
- `models/` — Mongoose models (`User`, `PasswordResetToken`).
- `modules/` — Vertical feature modules (`auth/`).
- `routes/` — Health/readiness probes (MongoDB + Redis) and `/api/v1` mount point.
- `types/` — Shared API envelope types.
- `utils/` — `AppError`, `asyncHandler`, `crypto`, `email`, `response`, `permissions`, and `validators`.

## Flow
```text
server.ts -> connectDatabase() + connectRedis() -> createApp() -> HTTP listen
Request -> middleware -> routes -> modules/auth -> MongoDB / Redis -> response / errorHandler
```
