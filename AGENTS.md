# Cadence Project Rules

Primary engineering rules for this repository. Follow these in every module and file.

## 1. Two Separate Top-Level Folders
- Keep the repo strictly split into **`backend/`** (Express + TypeScript + MongoDB) and **`frontend/`** (React + TypeScript + Vite).
- Do **not** merge into a monorepo workspace (`apps/`, `packages/`). Each side runs and deploys independently.

## 2. Numeric Enums Over Raw Strings
- Store fixed values in MongoDB as **numeric enum codes** (never raw strings like `"read"`, `"write"`, `"high"`, `"done"`).
- Keep matching enums and lookup maps (`*_LABEL`, `*_KEY`, `*_OPTIONS`) in `backend/src/constants/enums.ts` and `frontend/src/constants/enums.ts`.
- Never use raw magic numbers (`1`, `2`, `3`) or hardcoded status/role strings in code — always reference the enum (e.g. `BoardRole.WRITE`, `TaskPriority.HIGH`, `TaskStatus.DONE`).
- Permission hierarchy follows numeric order (`BoardRole.READ = 1 < BoardRole.WRITE = 2 < BoardRole.OWNER = 3`), so checks stay simple: `role >= requiredRole`.

## 3. Simple, Clean & Reusable Code
- Prefer simple, readable code over clever abstractions or heavy patterns.
- Build reusable common components in `frontend/src/components/ui/` and `frontend/src/components/feedback/` before repeating markup.
- Extract shared logic into small, focused helpers (`utils/`, `hooks/`, `services/`).
- Keep files short, single-purpose, and easy to debug.
- Use TypeScript strictly throughout — no `any` unless unavoidable and commented.

## 4. Short, Crisp Comments
- Keep comments **brief (1 line)** and focused on *why*, not long paragraphs.
- Skip obvious comments that only restate the code.

## 5. Folder `flow.md` Documentation
- Every folder containing source code must have a concise `flow.md` file explaining:
  - Purpose of the folder
  - What each file does
  - How data/execution flows inside it
- Update a folder's `flow.md` whenever you add or change files in that folder.

## 6. Module-by-Module Delivery
- Do **not** build multiple modules at once.
- Complete **one module end-to-end** (backend + frontend + `flow.md` + verification) before starting the next.
- Order:
  1. Foundation (`backend/` & `frontend/` structure, enums, DB, error handler, base UI)
  2. Auth Module (signup, login, refresh, logout, forgot/reset password)
  3. Boards Module (CRUD, sidebar, board views)
  4. Tasks & Dashboard Module (CRUD, search/filter, KPIs, drag-and-drop)
  5. Sharing & RBAC Module (members, roles, 403 enforcement, UI gating)
  6. Real-Time Module (Socket.IO sync & presence)
  7. Profile Module (name, avatar upload, change password)
  8. Polish, Tests & Deployment

## 7. Security & Error Consistency
- Always validate inputs with Zod schemas on both backend and frontend.
- Enforce all permissions on the backend (UI hiding/disabling is UX only).
- Return consistent API envelopes: `{ success: true, data }` or `{ success: false, error: { code, message, details?, requestId } }`.
- Never leak stack traces, password hashes, or token hashes in responses.
