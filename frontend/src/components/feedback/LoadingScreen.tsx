import { Loader2 } from 'lucide-react';

export function LoadingScreen({ label = 'Loading Cadence...' }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--bg-canvas)]">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand)] text-white font-semibold text-base shadow-sm">
        C
      </div>
      <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span>{label}</span>
      </div>
    </div>
  );
}
