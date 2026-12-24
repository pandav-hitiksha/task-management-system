import {
  Bell,
  CheckCheck,
  MessageSquare,
  ShieldAlert,
  UserPlus,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../../components/ui';
import { NotificationType } from '../../constants/enums';
import { cn } from '../../lib/cn';
import type { NotificationDto } from './notification.types';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from './useNotifications';

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function NotificationTypeIcon({ type }: { type: NotificationType }) {
  switch (type) {
    case NotificationType.TASK_COMMENT:
      return <MessageSquare className="h-3 w-3 text-sky-500" />;
    case NotificationType.BOARD_INVITED:
    case NotificationType.TASK_ASSIGNED:
      return <UserPlus className="h-3 w-3 text-emerald-500" />;
    case NotificationType.ROLE_UPDATED:
    case NotificationType.ACCESS_REVOKED:
      return <ShieldAlert className="h-3 w-3 text-amber-500" />;
    default:
      return <Zap className="h-3 w-3 text-[var(--brand-text)]" />;
  }
}

export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data } = useNotifications(true);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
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

  const handleOpenNotification = (item: NotificationDto) => {
    if (!item.readAt) {
      markRead.mutate(item.id);
    }
    setOpen(false);
    if (item.boardId) {
      navigate(`/boards/${item.boardId}`);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open notifications"
        title="Notifications"
        className={cn(
          'relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)]',
          'hover:border-[var(--brand)] hover:text-[var(--brand-text)] hover:bg-[var(--brand-soft)] transition-colors cursor-pointer',
          open && 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)]',
        )}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex min-w-[17px] h-[17px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-[var(--bg-surface)] tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 z-50 sm:w-[340px] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-popover)]">
          <div className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-canvas)]/55 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Notifications
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[var(--brand-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--brand-text)] tabular-nums">
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--brand-text)] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-default)]">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
                <Bell className="h-6 w-6 text-[var(--text-muted)]/50 mb-2" />
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  You're all caught up
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  Assignments, comments, and board invites appear here live.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const unread = !item.readAt;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenNotification(item)}
                    className={cn(
                      'flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors cursor-pointer',
                      unread
                        ? 'bg-[var(--brand-soft)]/35 hover:bg-[var(--brand-soft)]/60'
                        : 'hover:bg-[var(--bg-subtle)]/60',
                    )}
                  >
                    <div className="relative shrink-0 mt-0.5">
                      <Avatar
                        name={item.actor?.name ?? 'System'}
                        src={item.actor?.avatarUrl}
                        size="sm"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--bg-surface)] ring-1 ring-[var(--border-default)]">
                        <NotificationTypeIcon type={item.type} />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={cn(
                            'text-xs leading-snug',
                            unread
                              ? 'font-semibold text-[var(--text-primary)]'
                              : 'font-medium text-[var(--text-secondary)]',
                          )}
                        >
                          {item.title}
                        </p>
                        {unread && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--brand)]" />
                        )}
                      </div>
                      {item.message && (
                        <p className="line-clamp-2 text-[11px] text-[var(--text-muted)]">
                          {item.message}
                        </p>
                      )}
                      <p className="text-[10px] text-[var(--text-muted)]/90 tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
