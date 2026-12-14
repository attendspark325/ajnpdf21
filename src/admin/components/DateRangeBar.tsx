import type { DateRangeFilter, DateRangePreset } from '../types';

interface DateRangeBarProps {
  value: DateRangeFilter;
  onChange: (next: DateRangeFilter) => void;
}

const PRESETS: Array<{ id: DateRangePreset; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: 'custom', label: 'Custom' },
];

export function DateRangeBar({ value, onChange }: DateRangeBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div
        role="group"
        aria-label="Date range"
        className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F4F2EC] border border-[#E6E4DF]"
      >
        {PRESETS.map((preset) => {
          const active = value.range === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange({ ...value, range: preset.id })}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white text-[#1F2421] shadow-xs font-semibold'
                  : 'text-[#5C635F] hover:text-[#1F2421]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {value.range === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-1.5 text-[#5C635F]">
            <span>From</span>
            <input
              type="date"
              value={value.from}
              onChange={(e) => onChange({ ...value, from: e.target.value })}
              className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#E6E4DF] bg-white text-[#1F2421] font-mono text-xs"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-[#5C635F]">
            <span>To</span>
            <input
              type="date"
              value={value.to}
              onChange={(e) => onChange({ ...value, to: e.target.value })}
              className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#E6E4DF] bg-white text-[#1F2421] font-mono text-xs"
            />
          </label>
        </div>
      )}
    </div>
  );
}
