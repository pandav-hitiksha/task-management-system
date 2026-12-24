import { Moon, Sun } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { cn } from '../../lib/cn';

export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState(() => localStorage.getItem('cadence_theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('cadence_theme', dark ? 'dark' : 'light');
  }, [dark]);

  const handleToggle = (event: MouseEvent<HTMLButtonElement>) => {
    const nextDark = !dark;
    const root = document.documentElement;

    const applyTheme = () => {
      root.classList.toggle('dark', nextDark);
      localStorage.setItem('cadence_theme', nextDark ? 'dark' : 'light');
      setDark(nextDark);
    };

    const startTransition = document.startViewTransition?.bind(document);
    if (startTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const rect = event.currentTarget.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const transition = startTransition(applyTheme);
      transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${maxRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 900,
              easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => {});
      return;
    }

    // Smooth CSS fallback for browsers without View Transitions.
    root.classList.add('theme-transition');
    applyTheme();
    window.setTimeout(() => root.classList.remove('theme-transition'), 700);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-default)]',
        'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
        'transition-colors duration-300 cursor-pointer overflow-hidden',
        className,
      )}
    >
      <Sun
        className={cn(
          'h-4 w-4 transition-all duration-500 ease-in-out',
          dark ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0 absolute',
        )}
      />
      <Moon
        className={cn(
          'h-4 w-4 transition-all duration-500 ease-in-out',
          dark ? '-rotate-90 scale-0 opacity-0 absolute' : 'rotate-0 scale-100 opacity-100',
        )}
      />
    </button>
  );
}
