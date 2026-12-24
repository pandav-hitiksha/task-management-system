# Boards Feature (`frontend/src/features/boards`)

## Purpose
Board CRUD, sidebar listing, search, color selection, and focused board detail view.

## Files
- `board.types.ts` — `BoardDto` interface using numeric `BoardRole`.
- `board.schema.ts` — Zod form validation schema mirroring backend.
- `board.api.ts` — Axios calls to `/api/v1/boards` (auto-encrypted by `lib/api.ts`).
- `useBoards.ts` — TanStack Query hooks for list, detail, create, update, and delete.
- `BoardFormModal.tsx` — Reusable create/edit board modal with color preset picker.
- `BoardCard.tsx` — Board summary card with color stripe, role badge, and role-gated actions.
- `BoardsPage.tsx` — Overview grid with summary chips, search filter, skeletons, and empty state.
- `BoardDetailPage.tsx` — Focused `/boards/:boardId` view ready for Module 4 tasks.

## Flow
```text
BoardsPage / Sidebar -> useBoards -> board.api -> /api/v1/boards -> TanStack Query cache updates UI
```
