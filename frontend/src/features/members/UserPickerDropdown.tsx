import { Check, ChevronDown, Loader2, Search, Users, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar } from '../../components/ui';
import { cn } from '../../lib/cn';
import type { DirectoryUserDto } from './member.types';
import { useUserSearch } from './useMembers';

interface UserPickerDropdownProps {
  boardId: string;
  selectedUser: DirectoryUserDto | null;
  onSelect: (user: DirectoryUserDto | null) => void;
  disabled?: boolean;
  error?: string;
}

// Searchable, scroll-paginated directory picker so owners never type emails manually.
export function UserPickerDropdown({
  boardId,
  selectedUser,
  onSelect,
  disabled = false,
  error,
}: UserPickerDropdownProps) {
  const [open, setOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchInput.trim()), 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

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
    window.setTimeout(() => searchInputRef.current?.focus(), 20);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
  } = useUserSearch({
    q: debouncedQuery,
    excludeBoardId: boardId,
    enabled: open,
  });

  const users = useMemo(
    () => data?.pages.flatMap((page) => page.users) ?? [],
    [data],
  );
  const totalCount = data?.pages[0]?.pagination.total ?? 0;

  const handleListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (!hasNextPage || isFetchingNextPage) return;
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 48) {
      void fetchNextPage();
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Trigger button / selected user chip */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-left text-sm transition-all cursor-pointer',
          'bg-[var(--bg-surface)] text-[var(--text-primary)]',
          open
            ? 'border-[var(--brand)] ring-2 ring-[var(--brand)]/20'
            : error
              ? 'border-[var(--danger)]'
              : 'border-[var(--border-default)] hover:border-[var(--border-hover)]',
          disabled && 'opacity-60 cursor-not-allowed',
        )}
      >
        {selectedUser ? (
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Avatar
              name={selectedUser.name}
              src={selectedUser.avatarUrl}
              size="xs"
              className="h-6 w-6 text-[10px] shrink-0"
            />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {selectedUser.name}
              </p>
              <p className="truncate text-[10.5px] text-[var(--text-muted)]">
                {selectedUser.email}
              </p>
            </div>
          </div>
        ) : (
          <span className="flex items-center gap-2 text-xs text-[var(--text-muted)] truncate">
            <Users className="h-4 w-4 shrink-0 opacity-70" />
            Search &amp; select a teammate...
          </span>
        )}

        <div className="flex items-center gap-1 shrink-0">
          {selectedUser && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear selected user"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  onSelect(null);
                }
              }}
              className="rounded-md p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={cn(
              'h-4 w-4 text-[var(--text-muted)] transition-transform duration-150',
              open && 'rotate-180 text-[var(--brand-text)]',
            )}
          />
        </div>
      </button>

      {error && (
        <p className="mt-1 text-[11px] font-medium text-[var(--danger)]">{error}</p>
      )}

      {/* Searchable infinite-scroll popover */}
      {open && (
        <div
          className={cn(
            'absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-2xl border border-[var(--border-default)]',
            'bg-[var(--bg-surface)] shadow-[var(--shadow-popover)]',
          )}
        >
          {/* Sticky search header */}
          <div className="flex items-center gap-2 border-b border-[var(--border-default)] bg-[var(--bg-canvas)]/60 px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchInput('')}
                className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Scrollable user list */}
          <div
            onScroll={handleListScroll}
            className="max-h-56 overflow-y-auto p-1.5"
          >
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-6 text-xs text-[var(--text-muted)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--brand)]" />
                Loading teammates...
              </div>
            ) : isError ? (
              <p className="py-5 text-center text-xs text-[var(--danger)]">
                Could not load users. Please try again.
              </p>
            ) : users.length === 0 ? (
              <div className="py-6 text-center px-3">
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  {debouncedQuery
                    ? `No users matching "${debouncedQuery}"`
                    : 'All registered users already have access'}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {debouncedQuery
                    ? 'Try a different name or email address.'
                    : 'New signups will appear here automatically.'}
                </p>
              </div>
            ) : (
              <>
                {users.map((user) => {
                  const isSelected = selectedUser?.id === user.id;
                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => {
                        onSelect(user);
                        setOpen(false);
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-[var(--brand-soft)] text-[var(--brand-text)]'
                          : 'hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]',
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar
                          name={user.name}
                          src={user.avatarUrl}
                          size="sm"
                          className="shrink-0"
                        />
                        <div className="min-w-0 leading-tight">
                          <p className="truncate text-xs font-semibold">
                            {user.name}
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-muted)]">
                            {user.email}
                          </p>
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="h-4 w-4 shrink-0 text-[var(--brand)]" />
                      )}
                    </button>
                  );
                })}

                {isFetchingNextPage && (
                  <div className="flex items-center justify-center gap-1.5 py-2.5 text-[11px] text-[var(--text-muted)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--brand)]" />
                    Loading more...
                  </div>
                )}

                {!hasNextPage && totalCount > 0 && (
                  <p className="py-1.5 text-center text-[10.5px] text-[var(--text-muted)] tabular-nums">
                    Showing all {users.length} available user{users.length === 1 ? '' : 's'}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
