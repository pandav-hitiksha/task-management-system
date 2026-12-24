# Backend Config (`backend/src/config`)

## Purpose
Validated environment settings, MongoDB & Redis connections, and Pino logger.

## Files
- `env.ts` — Loads `.env`, validates with Zod (`JWT_ACCESS_EXPIRES_IN=1d`, `REFRESH_TOKEN_TTL_DAYS=2`, `REDIS_URL`).
- `logger.ts` — Pino logger with sensitive-field redaction.
- `db.ts` — Mongoose connect/disconnect and `isDatabaseConnected()`.
- `redis.ts` — `ioredis` client lifecycle and `isRedisConnected()`.

## Flow
```text
process.env -> env.ts -> logger.ts, db.ts & redis.ts -> server.ts / app.ts
```
