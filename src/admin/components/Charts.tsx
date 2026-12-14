import { useState } from 'react';

interface DailyPoint {
  date: string;
  value: number;
  secondary?: string;
}

interface DailyLineChartProps {
  data: DailyPoint[];
  accentColor?: string;
  fillColor?: string;
  valueLabel: string;
  emptyMessage: string;
}

function formatShortDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return `${months[monthIdx]} ${Number(parts[2])}`;
}

export function DailyLineChart({
  data,
  accentColor = '#2D6A4F',
  fillColor = '#ECF5F0',
  valueLabel,
  emptyMessage,
}: DailyLineChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const hasNonZero = data.some((d) => d.value > 0);
  if (data.length === 0 || !hasNonZero) {
    return (
      <div className="h-[220px] flex items-center justify-center text-center px-6 rounded-xl bg-[#FAF9F6] border border-[#E6E4DF]">
        <p className="text-sm text-[#5C635F] max-w-md">{emptyMessage}</p>
      </div>
    );
  }

  const width = 680;
  const height = 220;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxVal = Math.max(4, ...data.map((d) => d.value));
  const stepX = data.length > 1 ? chartW / (data.length - 1) : chartW / 2;

  const points = data.map((d, idx) => {
    const x = data.length > 1 ? padLeft + idx * stepX : padLeft + chartW / 2;
    const y = padTop + chartH - (d.value / maxVal) * chartH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`
      : '';

  const yTicks = [0, Math.round(maxVal / 2), maxVal];
  const labelIndices =
    data.length <= 7
      ? data.map((_, i) => i)
      : [0, Math.floor(data.length / 3), Math.floor((data.length * 2) / 3), data.length - 1];

  const activePoint = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div className="w-full">
      <div className="min-h-[24px] mb-2 flex items-center justify-between text-xs text-[#5C635F] tabular-nums">
        {activePoint ? (
          <span>
            <strong className="text-[#1F2421] font-semibold">
              {formatShortDate(activePoint.date)}
            </strong>{' '}
            · {activePoint.value.toLocaleString()} {valueLabel}
            {activePoint.secondary ? ` · ${activePoint.secondary}` : ''}
          </span>
        ) : (
          <span>Hover a day to inspect exact totals</span>
        )}
        <span className="font-mono text-[11px]">
          {formatShortDate(data[0].date)} – {formatShortDate(data[data.length - 1].date)}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[220px] overflow-visible"
        role="img"
        aria-label={`${valueLabel} chart`}
      >
        {yTicks.map((tick) => {
          const y = padTop + chartH - (tick / maxVal) * chartH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#E6E4DF"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#5C635F"
                className="font-mono"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill={fillColor} opacity="0.85" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={accentColor}
            strokeWidth="2.25"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {points.map((p, idx) => (
          <g
            key={p.date}
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
            className="cursor-pointer"
          >
            <rect
              x={p.x - Math.max(8, stepX / 2)}
              y={padTop}
              width={Math.max(16, stepX)}
              height={chartH}
              fill="transparent"
            />
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === idx ? 4.5 : data.length <= 14 ? 3 : 0}
              fill={accentColor}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          </g>
        ))}

        {labelIndices.map((idx) => {
          const p = points[idx];
          if (!p) return null;
          return (
            <text
              key={p.date}
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              fontSize="11"
              fill="#5C635F"
              className="font-mono"
            >
              {formatShortDate(p.date)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

interface BarDatum {
  label: string;
  value: number;
  meta?: string;
}

interface HorizontalBarChartProps {
  items: BarDatum[];
  accentColor?: string;
  emptyMessage: string;
}

export function HorizontalBarChart({
  items,
  accentColor = '#D96B27',
  emptyMessage,
}: HorizontalBarChartProps) {
  const maxVal = Math.max(0, ...items.map((i) => i.value));
  if (items.length === 0 || maxVal === 0) {
    return (
      <div className="py-12 px-4 text-center rounded-xl bg-[#FAF9F6] border border-[#E6E4DF]">
        <p className="text-sm text-[#5C635F]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {items.map((item) => {
        const pct = maxVal > 0 ? Math.max(2, Math.round((item.value / maxVal) * 100)) : 0;
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-[#1F2421] truncate">{item.label}</span>
              <span className="font-mono text-xs text-[#5C635F] tabular-nums shrink-0">
                <strong className="text-[#1F2421] font-semibold">
                  {item.value.toLocaleString()}
                </strong>
                {item.meta ? ` · ${item.meta}` : ''}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#F4F2EC] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{ width: `${pct}%`, backgroundColor: accentColor }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
