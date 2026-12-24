# Backend Constants (`backend/src/constants`)

## Purpose
Central numeric enums and lookup maps stored in MongoDB and used across backend services.

## Files
- `enums.ts` — `BoardRole`, `BoardPermission`, `ROLE_DEFAULT_PERMISSIONS`, `TaskPriority`, `TaskStatus`, `DueDateFilter`, `ErrorCode`, `BOARD_COLORS`, and `*_LABEL` / `*_KEY` maps.

## Flow
```text
Models, middleware & services import enum constants instead of raw strings or magic numbers.
```
