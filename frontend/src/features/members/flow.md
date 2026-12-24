# Members Feature (`frontend/src/features/members`)

## Purpose
Board sharing UI with searchable infinite-scroll user directory picker, role presets (`Read` / `Write`), and granular `BoardPermission` toggle controls.

## Files
- `member.types.ts` — `BoardMemberDto`, `DirectoryUserDto`, and `UserSearchResponse` interfaces.
- `member.schema.ts` — Zod schema for inviting users with role preset and optional granular permissions.
- `member.api.ts` — Axios calls to `/api/v1/users/search` and `/api/v1/boards/:boardId/members`.
- `useMembers.ts` — TanStack Query hooks including infinite `useUserSearch` and member mutations.
- `UserPickerDropdown.tsx` — Debounced, scroll-paginated teammate directory dropdown excluding existing members.
- `PermissionsMatrix.tsx` — Reusable granular permission toggle grid with `Read` / `Write` quick presets.
- `ShareBoardDialog.tsx` — Modal combining `UserPickerDropdown`, custom `InlineDropdown` presets, expandable `PermissionsMatrix`, and live member management.

## Flow
```text
BoardDetailPage -> ShareBoardDialog -> UserPickerDropdown (/users/search) + PermissionsMatrix -> useMembers -> /boards/:boardId/members
```
