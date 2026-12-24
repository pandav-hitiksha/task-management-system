# Profile Feature (`frontend/src/features/profile`)

## Purpose
Account settings UI for updating display name, uploading/removing profile pictures, and changing passwords with live strength feedback.

## Files
- `profile.schema.ts` — Zod schemas for profile name and password change (with `PASSWORD_CHECKLIST`).
- `profile.api.ts` — Axios calls to `/api/v1/profile` (`FormData` multipart upload skips payload encryption).
- `useProfile.ts` — TanStack Query mutation hooks syncing `AuthContext` and invalidating boards/tasks/reports/members caches.
- `AvatarUploader.tsx` — Drag-and-drop / click custom photo uploader plus a 6-item studio preset avatar picker gallery.
- `ProfilePage.tsx` — Clean settings layout inside `AppShell`.

## Flow
```text
/profile -> ProfilePage -> AvatarUploader / forms -> useProfile -> /api/v1/profile -> updates AuthContext & UI caches
```
