# Layout Components (`frontend/src/components/layout`)

## Purpose
Authenticated workspace chrome shared by Boards, Tasks, Sharing, and Profile pages.

## Files
- `AppShell.tsx` — Fixed desktop sidebar / mobile drawer, sticky header with optional `headerLeft`/`headerRight` slots, `ThemeToggle`, and top-right `HeaderProfileMenu`.
- `HeaderProfileMenu.tsx` — Top-right avatar button with Instagram-style live Socket.IO status dot (green/amber/rose) and popover menu (`Profile & Security`, `Sign out`).
- `Sidebar.tsx` — Single unified `Dashboard` nav item plus owned & shared board lists with color dots, task counts, and quick `+` board creation button.

## Flow
```text
ProtectedRoute -> Page wraps content in AppShell -> Sidebar lists boards via useBoards()
```
