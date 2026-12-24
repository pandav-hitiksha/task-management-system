import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

export interface PasswordInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  notched?: boolean;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, label, error, hint, leftIcon, required, notched = false, id, ...props }, ref) => {
    const [visible, setVisible] = useState(false);
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <div className="w-full space-y-1">
        <div className={cn('relative', notched && label && 'pt-2')}>
          {label && (
            <label
              htmlFor={inputId}
              className={cn(
                'block text-xs font-medium',
                notched
                  ? 'absolute left-3 top-0 z-10 bg-[var(--bg-surface)] px-1.5 text-[11px] font-semibold text-[var(--text-primary)]'
                  : 'mb-1.5 text-[var(--text-secondary)]',
              )}
            >
              {label}
              {required && <span className="ml-0.5 text-[var(--danger)]">*</span>}
            </label>
          )}
          <div className="relative">
            {leftIcon && (
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                {leftIcon}
              </span>
            )}
            <input
              ref={ref}
              id={inputId}
              type={visible ? 'text' : 'password'}
              required={required}
              aria-invalid={Boolean(error)}
              className={cn(
                'w-full rounded-lg border bg-[var(--bg-surface)] px-3.5 pr-10 text-sm text-[var(--text-primary)]',
                notched ? 'h-11' : 'h-9',
                'placeholder:text-[var(--text-muted)]/80 transition-colors',
                'focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/20 focus:border-[var(--brand)]',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                error
                  ? 'border-[var(--danger)] focus:ring-[var(--danger)]/20 focus:border-[var(--danger)]'
                  : 'border-[var(--border-default)] hover:border-[var(--border-hover)]',
                leftIcon && 'pl-10',
                className,
              )}
              {...props}
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {error ? (
          <p className="text-xs text-[var(--danger)]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[var(--text-muted)]">{hint}</p>
        ) : null}
      </div>
    );
  },
);

PasswordInput.displayName = 'PasswordInput';
