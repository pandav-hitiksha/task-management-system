# Feedback Components (`frontend/src/components/feedback`)

## Purpose
Reusable states for empty views, runtime errors, and full-page loading.

## Files
- `ConfirmDialog.tsx` — Reusable confirmation modal for destructive actions.
- `EmptyState.tsx` — Dashed card with icon, title, description, and optional action.
- `ErrorBoundary.tsx` — Catches React render errors with a reload screen.
- `LoadingScreen.tsx` — Centered Cadence mark and spinner.
- `index.ts` — Barrel export.

## Flow
```text
main.tsx -> ErrorBoundary -> LoadingScreen / Views -> EmptyState
```
