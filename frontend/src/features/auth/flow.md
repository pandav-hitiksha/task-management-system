# Auth Feature (`frontend/src/features/auth`)

## Purpose
Complete client-side authentication flow: signup, login, silent token refresh, logout, and forgot/reset password.

## Files
- `auth.types.ts` — `AuthUser` and `AuthSessionData` TypeScript interfaces.
- `auth.schema.ts` — Zod validation schemas matching backend rules.
- `auth.api.ts` — Thin API calls wrapping `/api/v1/auth/*`.
- `AuthContext.tsx` — Holds user state, restores session via `/auth/refresh` on mount, exposes `login`, `signup`, `logout`.
- `AuthGuards.tsx` — `ProtectedRoute` and `GuestRoute` redirect guards.
- `AuthLayout.tsx` — Floating royal-blue split hero layout with wave backdrop and carousel indicators.
- `AuthPreviewMockup.tsx` — Decorative tilted SaaS dashboard preview rendered inside `AuthLayout`.
- `LoginPage.tsx`, `SignupPage.tsx`, `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx` — Auth screens using notched inputs with icons.

## Flow
```text
App mount -> AuthProvider -> POST /auth/refresh -> sets in-memory token + user
Form submit -> Zod validate -> auth.api -> updates AuthContext -> ProtectedRoute renders /
```
