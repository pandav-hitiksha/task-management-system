import { Clock, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { formatClock } from './time.helpers';
import { useActiveTimers, useStopAnyTimer } from './useTimeTracking';

function getElapsed(startedAt: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
}

// Header live timer pill next to notifications/profile supporting multiple running task timers.
export function ActiveTimersBar() {
  const navigate = useNavigate();
  const { data: timers = [] } = useActiveTimers(true);
  const stopTimer = useStopAnyTimer();
  const [open, setOpen] = useState(false);
  const [, setTick] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (timers.length === 0) {
      setOpen(false);
      return;
    }
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [timers.length]);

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

  if (timers.length === 0) return null;

  const primary = timers[0];
  const primaryClock = formatClock(getElapsed(primary.startedAt));

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title="Active task timers"
        className={cn(
          'inline-flex h-9 items-center gap-2 rounded-xl border border-emerald-200/90 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700',
          'hover:border-emerald-400 transition-colors cursor-pointer dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
          open && 'ring-2 ring-emerald-500/25',
        )}
      >
        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
        <Clock className="h-3.5 w-3.5 shrink-0 hidden sm:inline" />
        <span className="font-mono tabular-nums">{primaryClock}</span>
        <span className="hidden md:inline truncate max-w-[120px] font-medium">
          {timers.length === 1 ? primary.taskTitle : `${timers.length} running`}
        </span>
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 z-50 sm:w-[320px] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-popover)]">
          <div className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-canvas)]/55 px-4 py-2.5">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              Running Timers ({timers.length})
            </span>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          </div>

          <div className="max-h-72 divide-y divide-[var(--border-default)] overflow-y-auto">
            {timers.map((timer) => (
              <div
                key={timer.id}
                className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 hover:bg-[var(--bg-subtle)]/50 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate(`/boards/${timer.boardId}`);
                  }}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <p className="truncate text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--brand-text)]">
                    {timer.taskTitle}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-[var(--text-muted)]">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: timer.boardColor }}
                    />
                    <span className="truncate">{timer.boardName}</span>
                  </p>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {formatClock(getElapsed(timer.startedAt))}
                  </span>
                  <button
                    type="button"
                    disabled={stopTimer.isPending}
                    onClick={() => stopTimer.mutate(timer.taskId)}
                    aria-label={`Stop timer for ${timer.taskTitle}`}
                    title="Stop timer"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                  >
                    <Square className="h-3 w-3 fill-current" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
