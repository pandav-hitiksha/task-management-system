import {
  Activity,
  Calendar,
  CheckSquare,
  Clock,
  FolderKanban,
  LayoutDashboard,
  Plus,
  Search,
  Star,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BoardRole } from '../../constants/enums';
import type { BoardDto } from '../../features/boards/board.types';
import { cn } from '../../lib/cn';
import { BrandMark } from '../ui';

const PINNED_STORAGE_KEY = 'cadence:pinned_boards';

function loadPinnedIds(): string[] {
  try {
    const raw = localStorage.getItem(PINNED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

interface SidebarProps {
  boards: BoardDto[];
  onCreateBoard: () => void;
  onOpenSearch?: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const PRIMARY_LINKS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/my-tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/time-logs', label: 'Time Logs', icon: Clock },
  { to: '/activity', label: 'Activity', icon: Activity },
  { to: '/team', label: 'Team', icon: Users },
] as const;

export function Sidebar({
  boards,
  onCreateBoard,
  onOpenSearch,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const location = useLocation();
  const [pinnedIds, setPinnedIds] = useState<string[]>(loadPinnedIds);

  useEffect(() => {
    try {
      localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(pinnedIds));
    } catch {
      // Ignore storage quota issues.
    }
  }, [pinnedIds]);

  const togglePin = (boardId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPinnedIds((prev) =>
      prev.includes(boardId) ? prev.filter((id) => id !== boardId) : [boardId, ...prev],
    );
  };

  const pinnedBoards = boards.filter((b) => pinnedIds.includes(b.id));
  const ownedBoards = boards.filter((b) => b.role === BoardRole.OWNER);
  const sharedBoards = boards.filter((b) => b.role !== BoardRole.OWNER);

  const renderBoardRow = (board: BoardDto, isShared = false) => {
    const active = location.pathname === `/boards/${board.id}`;
    const pinned = pinnedIds.includes(board.id);

    return (
      <Link
        key={board.id}
        to={`/boards/${board.id}`}
        onClick={onCloseMobile}
        className={cn(
          'group flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors',
          active
            ? 'bg-[var(--brand-soft)] text-[var(--brand-text)] font-medium'
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
        )}
      >
        {isShared ? (
          <FolderKanban className="h-3.5 w-3.5 shrink-0" style={{ color: board.color }} />
        ) : (
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: board.color }}
          />
        )}
        <span className="truncate flex-1">{board.name}</span>
        <button
          type="button"
          onClick={(e) => togglePin(board.id, e)}
          aria-label={pinned ? `Unpin ${board.name}` : `Pin ${board.name}`}
          title={pinned ? 'Unpin board' : 'Pin board'}
          className={cn(
            'rounded p-0.5 transition-opacity cursor-pointer',
            pinned
              ? 'opacity-100 text-amber-500'
              : 'opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-amber-500',
          )}
        >
          <Star className={cn('h-3 w-3', pinned && 'fill-amber-500')} />
        </button>
        {board.taskCount > 0 && (
          <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
            {board.taskCount}
          </span>
        )}
      </Link>
    );
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[var(--bg-surface)] border-r border-[var(--border-default)]">
      {/* Header */}
      <div className="flex h-14 shrink-0 items-center justify-between px-4 border-b border-[var(--border-default)]">
        <Link to="/" onClick={onCloseMobile} className="focus:outline-none">
          <BrandMark size="sm" />
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Search button (Ctrl+K) */}
      {onOpenSearch && (
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenSearch();
            }}
            className="flex w-full items-center justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 px-3 py-1.5 text-xs text-[var(--text-muted)] hover:border-[var(--brand)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5" />
              Quick search...
            </span>
            <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[9.5px] font-medium">
              Ctrl K
            </kbd>
          </button>
        </div>
      )}

      {/* Scrollable links */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        <div className="space-y-0.5">
          {PRIMARY_LINKS.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13.5px] font-medium transition-colors',
                  active
                    ? 'bg-[var(--brand-soft)] text-[var(--brand-text)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Pinned / Starred boards */}
        {pinnedBoards.length > 0 && (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 px-2.5">
              <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Pinned ({pinnedBoards.length})
              </span>
            </div>
            <div className="space-y-0.5">
              {pinnedBoards.map((board) =>
                renderBoardRow(board, board.role !== BoardRole.OWNER),
              )}
            </div>
          </div>
        )}

        {/* Owned boards */}
        <div className="space-y-1">
          <div className="flex items-center justify-between px-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              My Boards ({ownedBoards.length})
            </span>
            <button
              type="button"
              onClick={onCreateBoard}
              aria-label="Create board"
              className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {ownedBoards.length === 0 ? (
            <p className="px-2.5 py-1 text-xs text-[var(--text-muted)]">No boards yet</p>
          ) : (
            <div className="space-y-0.5">
              {ownedBoards.map((board) => renderBoardRow(board, false))}
            </div>
          )}
        </div>

        {/* Shared boards */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 px-2.5">
            <Users className="h-3 w-3 text-[var(--text-muted)]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Shared ({sharedBoards.length})
            </span>
          </div>

          {sharedBoards.length === 0 ? (
            <p className="px-2.5 py-1 text-xs text-[var(--text-muted)]">
              Boards shared with you will appear here.
            </p>
          ) : (
            <div className="space-y-0.5">
              {sharedBoards.map((board) => renderBoardRow(board, true))}
            </div>
          )}
        </div>
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[252px] shrink-0 lg:block">{navContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-full shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
