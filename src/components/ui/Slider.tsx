import { cn } from '../../lib/utils';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  formatValue?: (val: number) => string;
  onChange: (value: number) => void;
  className?: string;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  formatValue,
  onChange,
  className,
}: SliderProps) {
  const percent = max === min ? 0 : ((value - min) / (max - min)) * 100;
  const displayValue = formatValue ? formatValue(value) : `${value}${unit}`;

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-ink-secondary">{label}</span>
        <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[11px] text-ink">
          {displayValue}
        </span>
      </div>

      <div className="relative flex h-5 items-center">
        <div className="h-1 w-full overflow-hidden rounded-full bg-hairline">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-75"
            style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
          />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
        <div
          className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-accent bg-surface shadow-sm transition-[left] duration-75"
          style={{ left: `${Math.max(0, Math.min(100, percent))}%` }}
        />
      </div>
    </div>
  );
}