import { cn } from '../../lib/cn';
import { useSocket } from './SocketContext';

export function SyncIndicator() {
  const { status } = useSocket();

  const label =
    status === 'connected'
      ? 'Live'
      : status === 'connecting'
        ? 'Syncing'
        : 'Offline';

  return (
    <span
      title={`Real-time status: ${label}`}
      className={cn(
        'hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium',
        status === 'connected' &&
          'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
        status === 'connecting' &&
          'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
        status === 'disconnected' &&
          'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-muted)]',
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          status === 'connected' && 'bg-emerald-500 animate-pulse',
          status === 'connecting' && 'bg-amber-500 animate-pulse',
          status === 'disconnected' && 'bg-[var(--text-muted)]',
        )}
      />
      {label}
    </span>
  );
}
