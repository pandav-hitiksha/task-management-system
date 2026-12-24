# Profile Module (`backend/src/modules/profile`)

## Purpose
Manages user display name updates, secure avatar image uploads/removal, and password changes with Redis session rotation.

## Files
- `avatarUpload.middleware.ts` — Multer memory upload (2 MB max), MIME filter, magic-byte inspection (JPEG/PNG/WebP/GIF), UUID filename generation, and safe file deletion.
- `profile.schema.ts` — Zod validation for name updates and strong password change requests.
- `profile.service.ts` — Profile CRUD, atomic avatar replacement with old-file cleanup, and password change revoking other sessions.
- `profile.controller.ts` — Express handlers returning standardized API envelopes and rotating the refresh cookie on password change.
- `profile.routes.ts` — Authenticated routes mounted at `/api/v1/profile` (including `PATCH /avatar/preset`).
- `profile.test.ts` — Integration tests covering auth gating, name validation, spoofed/oversized avatar rejection, upload/replace/delete, and password change rotation.

## Flow
```text
/api/v1/profile -> authenticate -> multer/validate -> profile.service -> UserModel + uploads/avatars + Redis
```
