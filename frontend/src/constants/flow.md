# Frontend Constants (`frontend/src/constants`)

## Purpose
Central numeric enums and label/option lookup maps mirroring the backend DB codes.

## Files
- `enums.ts` — `BoardRole`, `BoardPermission`, `BOARD_PERMISSION_META`, `ROLE_DEFAULT_PERMISSIONS`, `TaskPriority`, `TaskStatus`, `DueDateFilter`, `BOARD_COLORS`, and `*_LABEL` / `*_OPTIONS` maps.

## Flow
```text
Numeric codes from API -> lookup maps in enums.ts -> readable badges & dropdown options
```
