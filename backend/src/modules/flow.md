# Backend Modules (`backend/src/modules`)

## Purpose
Feature-based vertical slices containing each domain's schema, service, controller, routes, and tests.

## Subfolders
- `auth/` — Authentication lifecycle (signup, login, Redis refresh, logout, me, forgot/reset password).
- `profile/` — Display name updates, magic-byte-verified avatar uploads, and password change with session rotation.
- `boards/` — Board CRUD, access resolution, and per-user isolation.
- `members/` — Board sharing, numeric role presets, granular `BoardPermission` enforcement, and RBAC matrix tests.
- `users/` — Authenticated, paginated user directory search for inviting collaborators.
- `tasks/` — Task CRUD, filters, gap ordering, bulk update, and cross-board move.
- `dashboard/` — Aggregated KPI summary (`total`, `completed`, `overdue`).
- `reports/` — Bounded date-range analytics, trends, and assignee workload.
