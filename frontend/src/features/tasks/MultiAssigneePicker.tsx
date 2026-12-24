import { Check, ChevronDown, Search, Users, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar } from '../../components/ui';
import { cn } from '../../lib/cn';
import type { TaskAssigneeSummary } from './task.types';

interface MultiAssigneePickerProps {
  label?: string;
  options: TaskAssigneeSummary[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  disabled?: boolean;
  error?: string;
}

// Attractive searchable multi-select dropdown for assigning 0, 1, or multiple teammates.
export function MultiAssigneePicker({
  label = 'Assignees',
  options,
  selectedIds,
  onChange,
  disabled = false,
  error,
}: MultiAssigneePickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const selectedUsers = useMemo(
    () => options.filter((u) => selectedIds.includes(u.id)),
    [options, selectedIds],
  );

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
    );
  }, [options, search]);

  const toggleId = (id: string) => {
    if (disabled) return;
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      {label && (
        <div className="flex items-center justify-between">
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            {label}
          </label>
          {selectedUsers.length > 0 && !disabled && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--danger)] transition-colors cursor-pointer"
            >
              Clear all
            </button>
          )}
        </div>
      )}

      {/* Trigger displaying selected user chips */}
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setOpen((prev) => !prev);
          }
        }}
        className={cn(
          'flex min-h-[40px] w-full flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition-colors',
          'bg-[var(--bg-surface)]',
          open
            ? 'border-[var(--brand)] ring-2 ring-[var(--brand)]/20'
            : error
              ? 'border-[var(--danger)]'
              : 'border-[var(--border-default)] hover:border-[var(--border-hover)]',
          disabled ? 'opacity-65 cursor-default' : 'cursor-pointer',
        )}
      >
        <div className="flex flex-1 flex-wrap items-center gap-1.5 min-w-0">
          {selectedUsers.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 px-1 text-xs text-[var(--text-muted)]">
              <Users className="h-3.5 w-3.5 opacity-75" />
              Unassigned — click to pick one or more teammates
            </span>
          ) : (
            selectedUsers.map((person) => (
              <span
                key={person.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] pl-1 pr-1.5 py-0.5 text-[11px] font-semibold text-[var(--brand-text)]"
              >
                <Avatar
                  name={person.name}
                  src={person.avatarUrl}
                  size="xs"
                  className="h-4 w-4 text-[8px] shrink-0"
                />
                <span className="max-w-[130px] truncate">{person.name}</span>
                {!disabled && (
                  <button
                    type="button"
                    aria-label={`Remove ${person.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleId(person.id);
                    }}
                    className="rounded-full p-0.5 hover:bg-[var(--brand)]/15 transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))
          )}
        </div>

        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150',
            open && 'rotate-180 text-[var(--brand-text)]',
          )}
        />
      </div>

      {error && (
        <p className="text-[11px] font-medium text-[var(--danger)]">{error}</p>
      )}

      {/* Searchable multi-select checklist popover */}
      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-popover)]">
          {options.length > 4 && (
            <div className="flex items-center gap-2 border-b border-[var(--border-default)] bg-[var(--bg-canvas)]/60 px-3 py-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter board members..."
                className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>
          )}

          <div className="max-h-52 overflow-y-auto p-1.5">
            {filteredOptions.length === 0 ? (
              <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                No matching board members
              </p>
            ) : (
              filteredOptions.map((person) => {
                const checked = selectedIds.includes(person.id);
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => toggleId(person.id)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer',
                      checked
                        ? 'bg-[var(--brand-soft)]/70 text-[var(--text-primary)]'
                        : 'hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={person.name} src={person.avatarUrl} size="sm" />
                      <div className="min-w-0 leading-tight">
                        <p className="truncate text-xs font-semibold">{person.name}</p>
                        <p className="truncate text-[11px] text-[var(--text-muted)]">
                          {person.email}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        'flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors',
                        checked
                          ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                          : 'border-[var(--border-hover)] bg-[var(--bg-surface)]',
                      )}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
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
