import { useEffect, useState, type ReactNode } from 'react';
import { BrandMark, ThemeToggle } from '../../components/ui';
import { AuthPreviewMockup } from './AuthPreviewMockup';

interface AuthLayoutProps {
  headingStart: string;
  headingAccent: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

const SLIDES = [
  {
    title: 'Effortlessly manage your\nteam and operations.',
    quote:
      '“Clarity turns busy teams into calm, unstoppable momentum across every shared board.”',
  },
  {
    title: 'Enforce permissions\nwithout slowing down.',
    quote:
      '“Owner, Write, and Read roles stay validated on every single request for total peace of mind.”',
  },
  {
    title: 'Stay in sync across\nevery shared board.',
    quote:
      '“Real-time updates keep everyone aligned the instant a task moves, changes, or completes.”',
  },
] as const;

export function AuthLayout({
  headingStart,
  headingAccent,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = SLIDES[activeSlide];

  return (
    <div className="min-h-screen bg-[var(--bg-surface)] p-3 sm:p-4 lg:h-screen lg:overflow-hidden">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-[1440px] lg:h-full lg:min-h-0 lg:grid-cols-2 lg:gap-5">
        {/* Left form column */}
        <div className="flex flex-col justify-between px-3 py-1.5 sm:px-8 sm:py-3 lg:min-h-0">
          <div className="flex shrink-0 items-center justify-between">
            <BrandMark />
            <ThemeToggle />
          </div>

          <div className="mx-auto w-full max-w-[400px] py-4">
            <div className="mb-5 space-y-1.5">
              <h1 className="text-[26px] font-bold tracking-tight text-[var(--text-primary)] leading-tight sm:text-[30px]">
                {headingStart}{' '}
                <span className="text-[var(--brand)]">{headingAccent}</span>
              </h1>
              <p className="text-sm text-[var(--text-muted)]">{subtitle}</p>
            </div>

            {children}

            {footer && (
              <div className="mt-5 text-center text-sm text-[var(--text-secondary)]">
                {footer}
              </div>
            )}
          </div>

          <p className="shrink-0 text-xs text-[var(--text-muted)]">
            &copy; {new Date().getFullYear()} Cadence Workspace
          </p>
        </div>

        {/* Right floating deep-teal obsidian hero column */}
        <div className="relative hidden min-h-0 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#0F766E] via-[#0D5F5B] to-[#042F2E] text-white lg:flex lg:flex-col">
          {/* Subtle ambient glow accents */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#2DD4BF]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 bottom-16 h-64 w-64 rounded-full bg-[#F59E0B]/15 blur-3xl"
          />
          {/* Subtle topographic contour wave background */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]"
            viewBox="0 0 800 900"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
          >
            <path d="M-80 120 C120 40, 260 220, 480 140 C660 80, 760 180, 900 100" stroke="#99F6E4" strokeWidth="1.5" />
            <path d="M-80 200 C160 110, 300 280, 520 200 C700 130, 780 240, 900 180" stroke="#99F6E4" strokeWidth="1.2" />
            <path d="M-80 300 C180 200, 340 360, 560 270 C720 200, 800 310, 900 260" stroke="#99F6E4" strokeWidth="1.2" />
            <path d="M-80 420 C140 330, 300 470, 520 390 C680 330, 780 410, 900 360" stroke="#99F6E4" strokeWidth="1" />
            <circle cx="680" cy="140" r="180" stroke="#99F6E4" strokeWidth="0.9" />
            <circle cx="680" cy="140" r="120" stroke="#99F6E4" strokeWidth="0.9" />
            <circle cx="110" cy="680" r="220" stroke="#99F6E4" strokeWidth="0.9" />
          </svg>

          <div className="relative z-10 shrink-0 px-8 pt-9 text-center xl:px-10 xl:pt-12">
            <h2 className="whitespace-pre-line text-2xl font-bold tracking-tight leading-snug xl:text-[32px]">
              {currentSlide.title}
            </h2>
            <p className="mx-auto mt-2.5 max-w-md text-xs leading-relaxed text-teal-100/85 xl:text-sm">
              {currentSlide.quote}
            </p>

            {/* Interactive carousel indicator */}
            <div className="mt-4 flex items-center justify-center gap-2 xl:mt-5">
              {SLIDES.map((slide, idx) => (
                <button
                  key={slide.title}
                  type="button"
                  aria-label={`Highlight ${idx + 1}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer xl:h-2 ${
                    idx === activeSlide
                      ? 'w-7 bg-[#5EEAD4] xl:w-8'
                      : 'w-1.5 bg-white/35 hover:bg-white/60 xl:w-2'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="relative z-10 mt-5 flex min-h-0 flex-1 items-center justify-center px-6 pb-6">
            <AuthPreviewMockup />
          </div>
        </div>
      </div>
    </div>
  );
}
