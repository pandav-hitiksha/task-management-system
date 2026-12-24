import { LogOut, UserCog } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { useSocket } from '../../features/realtime/SocketContext';
import { cn } from '../../lib/cn';
import { Avatar } from '../ui';

// Top-right avatar menu with Instagram-style presence/sync dot (green/orange/rose).
export function HeaderProfileMenu() {
  const { user, logout } = useAuth();
  const { status } = useSocket();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const statusMeta =
    status === 'connected'
      ? { label: 'Live sync active', dot: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' }
      : status === 'connecting'
        ? { label: 'Connecting...', dot: 'bg-amber-500 animate-pulse', text: 'text-amber-600 dark:text-amber-400' }
        : { label: 'Offline — reconnecting', dot: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400' };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={`${user?.name ?? 'Profile'} • ${statusMeta.label}`}
        aria-label="Open profile menu"
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          'relative inline-flex rounded-full p-0.5 transition-all cursor-pointer focus:outline-none',
          open
            ? 'ring-2 ring-[var(--brand)] ring-offset-2 ring-offset-[var(--bg-surface)]'
            : 'hover:ring-2 hover:ring-[var(--border-hover)] hover:ring-offset-1 hover:ring-offset-[var(--bg-surface)]',
        )}
      >
        <Avatar
          name={user?.name ?? 'User'}
          src={user?.avatarUrl}
          size="md"
          className="h-8 w-8"
        />
        {/* Instagram/Slack-style status dot */}
        <span
          aria-hidden="true"
          className={cn(
            'absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--bg-surface)]',
            statusMeta.dot,
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-popover)]"
        >
          {/* User identity header */}
          <div className="flex items-center gap-3 border-b border-[var(--border-default)] bg-[var(--bg-canvas)]/55 px-3.5 py-3">
            <div className="relative shrink-0">
              <Avatar name={user?.name ?? 'User'} src={user?.avatarUrl} size="md" className="h-9 w-9" />
              <span
                aria-hidden="true"
                className={cn(
                  'absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--bg-surface)]',
                  statusMeta.dot,
                )}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {user?.name}
              </p>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                {user?.email}
              </p>
              <p className={cn('mt-0.5 flex items-center gap-1.5 text-[10.5px] font-medium', statusMeta.text)}>
                <span className={cn('h-1.5 w-1.5 rounded-full', statusMeta.dot)} />
                {statusMeta.label}
              </p>
            </div>
          </div>

          <div className="p-1.5 space-y-0.5">
            <Link
              to="/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
            >
              <UserCog className="h-4 w-4 text-[var(--text-muted)]" />
              Profile &amp; Security
            </Link>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                void logout();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
