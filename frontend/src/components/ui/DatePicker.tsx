import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { cn } from '../../lib/cn';

export interface DatePickerProps {
  label?: string;
  value: string; // YYYY-MM-DD or ''
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const;

function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseYmd(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDisplay(value: string): string {
  const date = parseYmd(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

export function DatePicker({
  label,
  value,
  onChange,
  placeholder = 'Select date',
  disabled = false,
  error,
}: DatePickerProps) {
  const id = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const selectedDate = useMemo(() => parseYmd(value), [value]);
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const base = parseYmd(value) ?? new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  useEffect(() => {
    if (!open) return;
    const base = parseYmd(value) ?? new Date();
    setViewMonth(new Date(base.getFullYear(), base.getMonth(), 1));
  }, [open, value]);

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
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    // Monday-first weekday index (0..6).
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const gridStart = new Date(year, month, 1 - startOffset);

    return Array.from({ length: 42 }, (_, idx) => {
      const date = addDays(gridStart, idx);
      return {
        date,
        ymd: toYmd(date),
        inMonth: date.getMonth() === month,
      };
    });
  }, [viewMonth]);

  const todayYmd = toYmd(new Date());
  const monthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(viewMonth);

  const selectDate = (ymd: string) => {
    onChange(ymd);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[var(--text-secondary)]">
          {label}
        </label>
      )}

      {/* Entire field opens calendar popover on click */}
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={cn(
          'flex h-9 w-full items-center justify-between gap-2 rounded-lg border bg-[var(--bg-surface)] px-3 text-sm transition-colors',
          'focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/20 focus:border-[var(--brand)]',
          'disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
          error
            ? 'border-[var(--danger)]'
            : open
              ? 'border-[var(--brand)] ring-2 ring-[var(--brand)]/20'
              : 'border-[var(--border-default)] hover:border-[var(--border-hover)]',
        )}
      >
        <span className={cn('truncate', value ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]/80')}>
          {value ? formatDisplay(value) : placeholder}
        </span>

        <span className="flex items-center gap-1 shrink-0">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear date"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3 w-3" />
            </span>
          )}
          <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        </span>
      </button>

      {error && <p className="text-xs text-[var(--danger)]">{error}</p>}

      {open && (
        <div
          className={cn(
            'absolute bottom-full right-0 z-50 mb-2 w-[264px] rounded-2xl border border-[var(--border-default)]',
            'bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-popover)]',
          )}
        >
          {/* Quick presets */}
          <div className="mb-2.5 flex items-center gap-1.5 border-b border-[var(--border-default)] pb-2.5">
            <button
              type="button"
              onClick={() => selectDate(todayYmd)}
              className="flex-1 rounded-md bg-[var(--bg-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-text)] transition-colors cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => selectDate(toYmd(addDays(new Date(), 1)))}
              className="flex-1 rounded-md bg-[var(--bg-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-text)] transition-colors cursor-pointer"
            >
              Tomorrow
            </button>
            <button
              type="button"
              onClick={() => selectDate(toYmd(addDays(new Date(), 7)))}
              className="flex-1 rounded-md bg-[var(--bg-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-text)] transition-colors cursor-pointer"
            >
              +1 week
            </button>
          </div>

          {/* Month navigation */}
          <div className="mb-2 flex items-center justify-between px-0.5">
            <span className="text-xs font-semibold text-[var(--text-primary)]">{monthLabel}</span>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}
                className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}
                className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Weekdays */}
          <div className="mb-1 grid grid-cols-7 text-center">
            {WEEKDAYS.map((day) => (
              <span key={day} className="text-[10.5px] font-medium text-[var(--text-muted)]">
                {day}
              </span>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-0.5">
            {calendarDays.map((cell) => {
              const isSelected = selectedDate ? cell.ymd === value : false;
              const isToday = cell.ymd === todayYmd;
              return (
                <button
                  key={cell.ymd}
                  type="button"
                  onClick={() => selectDate(cell.ymd)}
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-lg text-xs tabular-nums transition-colors cursor-pointer mx-auto',
                    isSelected
                      ? 'bg-[var(--brand)] text-white font-semibold shadow-sm'
                      : isToday
                        ? 'ring-1 ring-[var(--brand)] text-[var(--brand-text)] font-semibold hover:bg-[var(--brand-soft)]'
                        : cell.inMonth
                          ? 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                          : 'text-[var(--text-muted)]/45 hover:bg-[var(--bg-subtle)]',
                  )}
                >
                  {cell.date.getDate()}
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="mt-2 flex items-center justify-between border-t border-[var(--border-default)] pt-2 px-1">
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => selectDate(todayYmd)}
              className="text-[11px] font-semibold text-[var(--brand-text)] hover:underline cursor-pointer"
            >
              Jump to today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
