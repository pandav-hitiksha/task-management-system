# Frontend Utils (`frontend/src/utils`)

## Purpose
Small, pure helper functions used across frontend features.

## Files
- `permissions.ts` — Numeric RBAC & granular `BoardPermission` UI-gating helpers (`hasBoardPermission`, `canCreateTask`, `canEditTask`, `canDeleteTask`, `canMoveTaskPerm`, `canViewReports`, `canManageMembers`, `canEditBoard`, `canDeleteBoard`, `canMoveTask`, `getRoleLabel`).

## Flow
```text
Board role code from API -> permissions.ts -> show/hide or enable/disable UI actions
```
