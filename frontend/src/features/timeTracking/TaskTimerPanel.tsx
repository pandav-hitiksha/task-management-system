import { Clock, Play, Square, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Avatar, Button } from '../../components/ui';
import { cn } from '../../lib/cn';
import { useAuth } from '../auth/AuthContext';
import { formatClock, formatDuration } from './time.helpers';
import {
  useDeleteTimeEntry,
  useStartTimer,
  useStopTimer,
  useTaskTimeEntries,
} from './useTimeTracking';

interface TaskTimerPanelProps {
  taskId: string;
  isBoardOwner?: boolean;
  isDone?: boolean;
}

export function TaskTimerPanel({
  taskId,
  isBoardOwner = false,
  isDone = false,
}: TaskTimerPanelProps) {
  const { user } = useAuth();
  const [note, setNote] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);

  const { data } = useTaskTimeEntries(taskId);
  const startTimer = useStartTimer(taskId);
  const stopTimer = useStopTimer(taskId);
  const deleteEntry = useDeleteTimeEntry(taskId);

  const activeEntry = data?.activeEntry ?? null;
  const entries = data?.entries ?? [];
  const totalCompleted = entries
    .filter((e) => !e.isRunning)
    .reduce((sum, e) => sum + e.durationSeconds, 0);

  useEffect(() => {
    if (!activeEntry) {
      setElapsedSec(0);
      return;
    }
    const update = () => {
      const diff = Math.max(
        0,
        Math.floor((Date.now() - new Date(activeEntry.startedAt).getTime()) / 1000),
      );
      setElapsedSec(diff);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [activeEntry]);

  const handleToggle = async () => {
    if (activeEntry) {
      await stopTimer.mutateAsync();
    } else {
      await startTimer.mutateAsync(note);
      setNote('');
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/55 p-3">
      {/* Header row with live clock */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
          <Clock className={cn('h-3.5 w-3.5', activeEntry ? 'text-emerald-500 animate-pulse' : 'text-[var(--brand-text)]')} />
          Time Tracker
        </div>
        <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
          Total: <strong className="text-[var(--text-primary)]">{formatDuration(totalCompleted + elapsedSec)}</strong>
        </span>
      </div>

      {/* Live Start / Stop control */}
      {isDone && !activeEntry ? (
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-center text-[11px] font-medium text-[var(--text-muted)]">
          Task is completed — timer cannot be started.
        </div>
      ) : (
        <div className="flex items-center gap-2">
          {activeEntry ? (
            <div className="flex flex-1 items-center justify-between rounded-lg border border-emerald-200/80 bg-emerald-50 px-3 py-1.5 dark:border-emerald-500/30 dark:bg-emerald-500/15">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Running
              </span>
              <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {formatClock(elapsedSec)}
              </span>
            </div>
          ) : (
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note (e.g. API fix)..."
              maxLength={240}
              className="h-8 flex-1 min-w-0 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand)] focus:outline-none"
            />
          )}

          <Button
            type="button"
            size="sm"
            variant={activeEntry ? 'danger' : 'primary'}
            loading={startTimer.isPending || stopTimer.isPending}
            onClick={() => void handleToggle()}
            className="h-8 rounded-lg px-3 shrink-0"
          >
            {activeEntry ? (
              <>
                <Square className="h-3 w-3 fill-current" />
                Stop
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current" />
                Start
              </>
            )}
          </Button>
        </div>
      )}

      {/* Compact recent sessions */}
      {entries.length > 0 && (
        <div className="max-h-28 space-y-1 overflow-y-auto border-t border-[var(--border-default)]/70 pt-2">
          {entries.slice(0, 6).map((entry) => {
            const canDelete = entry.userId === user?.id || isBoardOwner;
            return (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 rounded-md px-1.5 py-1 text-[11px] hover:bg-[var(--bg-surface)] transition-colors"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Avatar
                    name={entry.user?.name ?? 'User'}
                    src={entry.user?.avatarUrl}
                    size="xs"
                    className="h-4 w-4 text-[8px] shrink-0"
                  />
                  <span className="truncate font-medium text-[var(--text-secondary)]">
                    {entry.note || (entry.user?.name.split(/\s+/)[0] ?? 'Session')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[10.5px] font-semibold text-[var(--text-primary)] tabular-nums">
                    {entry.isRunning ? 'Live' : formatDuration(entry.durationSeconds)}
                  </span>
                  {canDelete && !entry.isRunning && (
                    <button
                      type="button"
                      aria-label="Delete time entry"
                      onClick={() => deleteEntry.mutate(entry.id)}
                      className="text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
