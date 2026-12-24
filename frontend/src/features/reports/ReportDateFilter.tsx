import { DatePicker } from '../../components/ui';
import { cn } from '../../lib/cn';
import { getPresetDateRange } from './useReports';

interface ReportDateFilterProps {
  from: string;
  to: string;
  activePreset: number | 'custom';
  onChange: (next: { from: string; to: string; preset: number | 'custom' }) => void;
}

const PRESETS = [
  { days: 7, label: '7D' },
  { days: 30, label: '30D' },
  { days: 90, label: '90D' },
] as const;

// Mandatory bounded date filter so MongoDB aggregations stay fast and indexed.
export function ReportDateFilter({
  from,
  to,
  activePreset,
  onChange,
}: ReportDateFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5">
        {PRESETS.map((preset) => (
          <button
            key={preset.days}
            type="button"
            onClick={() => {
              const range = getPresetDateRange(preset.days);
              onChange({ ...range, preset: preset.days });
            }}
            className={cn(
              'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer tabular-nums',
              activePreset === preset.days
                ? 'bg-[var(--brand)] text-white shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]',
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
        <div className="w-[155px] sm:w-[176px] flex-1 sm:flex-none">
          <DatePicker
            value={from}
            placeholder="From date"
            onChange={(val) => val && onChange({ from: val, to, preset: 'custom' })}
          />
        </div>
        <span className="text-xs text-[var(--text-muted)]">to</span>
        <div className="w-[155px] sm:w-[176px] flex-1 sm:flex-none">
          <DatePicker
            value={to}
            placeholder="To date"
            onChange={(val) => val && onChange({ from, to: val, preset: 'custom' })}
          />
        </div>
      </div>
    </div>
  );
}
