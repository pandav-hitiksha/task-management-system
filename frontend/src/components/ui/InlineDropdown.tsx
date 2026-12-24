import { Check } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

export interface DropdownOption<T extends string | number> {
  value: T;
  label: string;
  icon?: ReactNode;
  description?: string;
}

interface InlineDropdownProps<T extends string | number> {
  value?: T;
  options: readonly DropdownOption<T>[];
  onSelect: (value: T) => void;
  trigger: ReactNode;
  align?: 'left' | 'right';
  side?: 'bottom' | 'top';
  disabled?: boolean;
  menuWidthClass?: string;
  className?: string;
  ariaLabel?: string;
}

// Reusable custom popover menu replacing native OS <select> across light and dark modes.
export function InlineDropdown<T extends string | number>({
  value,
  options,
  onSelect,
  trigger,
  align = 'left',
  side = 'bottom',
  disabled = false,
  menuWidthClass = 'min-w-[168px]',
  className,
  ariaLabel,
}: InlineDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn('relative inline-flex', className)}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setOpen((prev) => !prev);
        }}
        className={cn(
          'inline-flex items-center focus:outline-none',
          disabled ? 'cursor-default opacity-75' : 'cursor-pointer',
        )}
      >
        {trigger}
      </button>

      {open && (
        <div
          role="listbox"
          className={cn(
            'absolute z-50 max-h-56 overflow-y-auto rounded-xl border border-[var(--border-default)]',
            'bg-[var(--bg-surface)] p-1.5 shadow-[var(--shadow-popover)]',
            side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
            align === 'right' ? 'right-0' : 'left-0',
            menuWidthClass,
          )}
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer',
                  selected
                    ? 'bg-[var(--brand-soft)] text-[var(--brand-text)] font-semibold'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]',
                )}
              >
                <span className="flex items-start gap-2.5 min-w-0">
                  {opt.icon && <span className="mt-0.5 shrink-0">{opt.icon}</span>}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{opt.label}</span>
                    {opt.description && (
                      <span className="block text-[10.5px] font-normal text-[var(--text-muted)] leading-snug">
                        {opt.description}
                      </span>
                    )}
                  </span>
                </span>
                {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--brand)]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
