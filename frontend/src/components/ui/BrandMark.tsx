import { cn } from '../../lib/cn';

interface BrandMarkProps {
  className?: string;
  size?: 'sm' | 'md';
  showText?: boolean;
  tone?: 'default' | 'dark';
}

export function BrandMark({
  className,
  size = 'md',
  showText = true,
  tone = 'default',
}: BrandMarkProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <img
        src="/favicon.svg"
        alt="Cadence logo"
        className={cn(iconSize, 'shrink-0 rounded-lg shadow-sm')}
      />
      {showText && (
        <span
          className={cn(
            'font-bold tracking-tight',
            tone === 'dark' ? 'text-slate-900' : 'text-[var(--text-primary)]',
            size === 'sm' ? 'text-[15px]' : 'text-xl',
          )}
        >
          Cadence
        </span>
      )}
    </div>
  );
}
