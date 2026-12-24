import { Lock } from 'lucide-react';
import {
  BOARD_PERMISSION_META,
  BOARD_PERMISSION_VALUES,
  BoardPermission,
  BoardRole,
  ROLE_DEFAULT_PERMISSIONS,
  type BoardPermissionGroup,
} from '../../constants/enums';
import { cn } from '../../lib/cn';

interface PermissionsMatrixProps {
  permissions: BoardPermission[];
  onChange: (next: BoardPermission[]) => void;
  disabled?: boolean;
  compact?: boolean;
}

const PERMISSION_GROUPS: readonly BoardPermissionGroup[] = [
  'Board',
  'Tasks',
  'Analytics & Reports',
  'Collaboration',
];

export function isPresetActive(
  permissions: BoardPermission[],
  role: typeof BoardRole.READ | typeof BoardRole.WRITE,
): boolean {
  const preset = ROLE_DEFAULT_PERMISSIONS[role];
  if (permissions.length !== preset.length) return false;
  return preset.every((p) => permissions.includes(p));
}

// Categorized toggle grid for granular BoardPermission flags with Read/Write quick presets.
export function PermissionsMatrix({
  permissions,
  onChange,
  disabled = false,
  compact = false,
}: PermissionsMatrixProps) {
  const togglePermission = (perm: BoardPermission) => {
    if (disabled || BOARD_PERMISSION_META[perm].locked) return;
    const exists = permissions.includes(perm);
    const next = exists
      ? permissions.filter((p) => p !== perm)
      : [...permissions, perm];
    if (!next.includes(BoardPermission.VIEW_BOARD)) {
      next.unshift(BoardPermission.VIEW_BOARD);
    }
    onChange(next.sort((a, b) => a - b));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Permissions ({permissions.length}/{BOARD_PERMISSION_VALUES.length})
        </span>
        <div className="flex items-center gap-1.5">
          {([BoardRole.READ, BoardRole.WRITE] as const).map((presetRole) => {
            const active = isPresetActive(permissions, presetRole);
            return (
              <button
                key={presetRole}
                type="button"
                disabled={disabled}
                onClick={() => onChange([...ROLE_DEFAULT_PERMISSIONS[presetRole]])}
                className={cn(
                  'rounded-md border px-2 py-0.5 text-[10.5px] font-semibold transition-colors cursor-pointer',
                  active
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]',
                  disabled && 'opacity-50 cursor-not-allowed',
                )}
              >
                {presetRole === BoardRole.READ ? 'Read preset' : 'Write preset'}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        {PERMISSION_GROUPS.map((group) => {
          const items = BOARD_PERMISSION_VALUES.filter(
            (perm) => BOARD_PERMISSION_META[perm].group === group,
          );
          if (items.length === 0) return null;

          return (
            <div key={group} className="space-y-1.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]/90 px-0.5">
                {group}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {items.map((perm) => {
                  const meta = BOARD_PERMISSION_META[perm];
                  const checked = Boolean(meta.locked) || permissions.includes(perm);
                  const locked = Boolean(meta.locked);

                  return (
                    <button
                      key={perm}
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      disabled={disabled || locked}
                      onClick={() => togglePermission(perm)}
                      className={cn(
                        'flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition-all',
                        checked
                          ? 'border-[var(--brand)]/35 bg-[var(--brand-soft)]/55'
                          : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--border-hover)]',
                        locked || disabled ? 'cursor-default opacity-80' : 'cursor-pointer',
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                          {meta.label}
                          {locked && <Lock className="h-3 w-3 text-[var(--text-muted)]" />}
                        </p>
                        {!compact && (
                          <p className="truncate text-[10.5px] text-[var(--text-muted)]">
                            {meta.description}
                          </p>
                        )}
                      </div>

                      <span
                        className={cn(
                          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200',
                          checked ? 'bg-[var(--brand)]' : 'bg-[var(--border-hover)]',
                        )}
                      >
                        <span
                          className={cn(
                            'inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200',
                            checked ? 'translate-x-[18px]' : 'translate-x-[3px]',
                          )}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
