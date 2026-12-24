import { Menu } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { BoardFormModal } from '../../features/boards/BoardFormModal';
import type { BoardFormValues } from '../../features/boards/board.schema';
import { useBoards, useCreateBoard } from '../../features/boards/useBoards';
import { NotificationBell } from '../../features/notifications/NotificationBell';
import { ActiveTimersBar } from '../../features/timeTracking/ActiveTimersBar';
import { CommandPalette } from '../../features/workspace/CommandPalette';
import { ThemeToggle } from '../ui';
import { HeaderProfileMenu } from './HeaderProfileMenu';
import { Sidebar } from './Sidebar';

interface AppShellProps {
  title?: string;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  title = 'Workspace',
  headerLeft,
  headerRight,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { data: boards = [] } = useBoards();
  const createBoard = useCreateBoard();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCreate = async (values: BoardFormValues) => {
    await createBoard.mutateAsync(values);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar
        boards={boards}
        onCreateBoard={() => setCreateOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex flex-1 min-w-0 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 sm:gap-3 border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] lg:hidden cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            {headerLeft ?? (
              <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {title}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {headerRight}
            <ActiveTimersBar />
            <NotificationBell />
            <ThemeToggle />
            <HeaderProfileMenu />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 lg:px-7">
          <div className="mx-auto max-w-[1600px]">{children}</div>
        </main>
      </div>

      <BoardFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
        loading={createBoard.isPending}
      />

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        boards={boards}
      />
    </div>
  );
}
