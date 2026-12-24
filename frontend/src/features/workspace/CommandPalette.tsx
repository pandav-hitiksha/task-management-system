import {
  Activity,
  Calendar,
  CheckSquare,
  Clock,
  FolderKanban,
  LayoutDashboard,
  Search,
  UserCog,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { BoardDto } from '../boards/board.types';
import { useTasks } from '../tasks/useTasks';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  boards: BoardDto[];
}

const QUICK_PAGES = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'My Tasks', to: '/my-tasks', icon: CheckSquare },
  { label: 'Calendar', to: '/calendar', icon: Calendar },
  { label: 'Time Logs', to: '/time-logs', icon: Clock },
  { label: 'Activity Feed', to: '/activity', icon: Activity },
  { label: 'Team Directory', to: '/team', icon: Users },
  { label: 'Profile & Security', to: '/profile', icon: UserCog },
] as const;

export function CommandPalette({ open, onClose, boards }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: tasks = [] } = useTasks({}, open);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const q = query.trim().toLowerCase();

  const pages = useMemo(
    () => QUICK_PAGES.filter((p) => !q || p.label.toLowerCase().includes(q)),
    [q],
  );
  const matchedBoards = useMemo(
    () => boards.filter((b) => !q || b.name.toLowerCase().includes(q)).slice(0, 6),
    [boards, q],
  );
  const matchedTasks = useMemo(
    () =>
      (q ? tasks.filter((t) => t.title.toLowerCase().includes(q)) : tasks).slice(0, 6),
    [tasks, q],
  );

  if (!open) return null;

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
    >
      <div
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-popover)]">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-default)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page, board, or task..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {pages.length > 0 && (
            <div>
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Pages
              </p>
              {pages.map((p) => {
                const Icon = p.icon;
                return (
                  <button
                    key={p.to}
                    type="button"
                    onClick={() => go(p.to)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-text)] transition-colors cursor-pointer"
                  >
                    <Icon className="h-3.5 w-3.5 opacity-75" />
                    {p.label}
                  </button>
                );
              })}
            </div>
          )}

          {matchedBoards.length > 0 && (
            <div>
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Boards
              </p>
              {matchedBoards.map((board) => (
                <button
                  key={board.id}
                  type="button"
                  onClick={() => go(`/boards/${board.id}`)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-text)] transition-colors cursor-pointer"
                >
                  <FolderKanban className="h-3.5 w-3.5 shrink-0" style={{ color: board.color }} />
                  <span className="truncate">{board.name}</span>
                </button>
              ))}
            </div>
          )}

          {matchedTasks.length > 0 && (
            <div>
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Tasks
              </p>
              {matchedTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => go(`/boards/${task.boardId}`)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <CheckSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  <span className="truncate">{task.title}</span>
                </button>
              ))}
            </div>
          )}

          {pages.length === 0 && matchedBoards.length === 0 && matchedTasks.length === 0 && (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              No results found for "{query}".
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
