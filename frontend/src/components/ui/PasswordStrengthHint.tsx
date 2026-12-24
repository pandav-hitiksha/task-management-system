import { Check } from 'lucide-react';
import { PASSWORD_RULES } from '../../features/auth/auth.schema';
import { cn } from '../../lib/cn';

// Compact live password checklist reusable across Signup, Reset, and Profile Change Password.
export function PasswordStrengthHint({ password }: { password: string }) {
  if (!password) return null;

  const passedCount = PASSWORD_RULES.filter((rule) => rule.test(password)).length;
  const pct = (passedCount / PASSWORD_RULES.length) * 100;
  const barColor =
    passedCount <= 2
      ? 'bg-rose-500'
      : passedCount <= 4
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  return (
    <div className="space-y-1.5 pt-0.5">
      <div className="h-1 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-300', barColor)}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {PASSWORD_RULES.map((rule) => {
          const passed = rule.test(password);
          return (
            <span
              key={rule.id}
              className={cn(
                'inline-flex items-center gap-1 text-[10.5px] transition-colors',
                passed
                  ? 'font-medium text-emerald-600 dark:text-emerald-400'
                  : 'text-[var(--text-muted)]',
              )}
            >
              <Check className={cn('h-3 w-3', passed ? 'opacity-100' : 'opacity-30')} />
              {rule.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
