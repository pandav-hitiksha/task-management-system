# UI Primitives (`frontend/src/components/ui`)

## Purpose
Reusable, theme-aware base components shared across all screens.

## Files
- `Avatar.tsx` — Initials or image avatar helper.
- `Badge.tsx` — Muted status/priority/role pill with optional dot.
- `BrandMark.tsx` — Geometric Cadence SVG logo mark and optional wordmark.
- `Button.tsx` — Standard button (`primary`, `secondary`, `ghost`, `danger`) with loading spinner.
- `Card.tsx` — Surface container with hairline border and subtle elevation.
- `DatePicker.tsx` — Custom themed popover calendar with quick presets (`Today`, `Tomorrow`, `+1 week`).
- `InlineDropdown.tsx` — Reusable custom popover menu replacing native OS `<select>` in light and dark modes.
- `Input.tsx` — Labeled form input with optional notched border label, required mark, leading icon, and built-in show/hide password toggle for `type="password"`.
- `Modal.tsx` — Accessible dialog shell with Escape handling and backdrop click close.
- `PasswordInput.tsx` — Password field with optional notched label, leading icon, and show/hide toggle.
- `PasswordStrengthHint.tsx` — Compact live checklist and strength bar for strong password rules.
- `Select.tsx` — Styled native select matching `Input`.
- `Skeleton.tsx` — Animated loading placeholder.
- `Textarea.tsx` — Styled multi-line input matching `Input`.
- `ThemeToggle.tsx` — Reusable light/dark switcher with smooth View Transition circular reveal.
- `Tooltip.tsx` — Lightweight CSS hover/focus tooltip for icon-only actions.
- `index.ts` — Barrel export.

## Flow
```text
styles/index.css tokens -> UI primitives -> feedback & feature views
```
