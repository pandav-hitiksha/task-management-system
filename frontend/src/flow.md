# Frontend Source (`frontend/src`)

## Purpose
Root of the standalone Cadence React + TypeScript + Vite frontend.

## Structure
- `main.tsx` — Mounts React with `ErrorBoundary` and `QueryClientProvider`.
- `App.tsx` — Configures `BrowserRouter`, `AuthProvider`, `Toaster`, and route guards.
- `components/` — Reusable `ui/` and `feedback/` components.
- `constants/` — Numeric enums and label/option maps mirroring backend.
- `features/` — Feature slices (`auth/`, with boards/tasks/sharing coming next).
- `lib/` — Axios client with silent refresh queue and `cn()` class merger.
- `styles/` — Tailwind v4 stylesheet and light/dark CSS tokens.
- `types/` — API response TypeScript interfaces.
- `utils/` — Pure UI helpers (`permissions.ts`).

## Flow
```text
index.html -> main.tsx -> ErrorBoundary -> QueryClientProvider -> App.tsx -> AuthProvider -> Routes
```
