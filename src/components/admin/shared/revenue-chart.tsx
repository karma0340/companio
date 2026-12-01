import React from 'react';

export interface RevenuePoint {
  label: string;
  amount: number;
  count: number;
}

export function RevenueChart({ points }: { points: RevenuePoint[] }) {
  const safePoints = points.length > 0 ? points : [{ label: 'Today', amount: 0, count: 0 }];
  const maxVal = Math.max(100, ...safePoints.map((p) => p.amount));
  const width = 600;
  const height = 165;
  const padX = 14;
  const padTop = 18;
  const baseLineY = 144;
  const usableH = baseLineY - padTop;

  const coords = safePoints.map((p, idx) => {
    const x =
      safePoints.length === 1
        ? width / 2
        : padX + (idx * (width - padX * 2)) / (safePoints.length - 1);
    const y = baseLineY - (p.amount / maxVal) * usableH;
    return { x, y, ...p };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseLineY} L ${coords[0].x.toFixed(1)} ${baseLineY} Z`
      : '';
  const last = coords[coords.length - 1];

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
        <defs>
          <linearGradient id="adminHybridArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7B5CF0" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#7B5CF0" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <line x1="0" y1="36" x2={width} y2="36" stroke="#F1F5F9" strokeWidth="1" />
        <line x1="0" y1="74" x2={width} y2="74" stroke="#F1F5F9" strokeWidth="1" />
        <line x1="0" y1="112" x2={width} y2="112" stroke="#F1F5F9" strokeWidth="1" />
        <line x1="0" y1={baseLineY} x2={width} y2={baseLineY} stroke="#E2E8F0" strokeWidth="1.5" />
        {areaPath && <path d={areaPath} fill="url(#adminHybridArea)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#7B5CF0"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {coords.map((pt, idx) => (
          <circle
            key={pt.label + idx}
            cx={pt.x}
            cy={pt.y}
            r={idx === coords.length - 1 ? 5 : 2.5}
            fill={idx === coords.length - 1 ? '#C6F432' : '#7B5CF0'}
            stroke="#141414"
            strokeWidth={idx === coords.length - 1 ? 2 : 1}
          >
            <title>{`${pt.label}: INR ${pt.amount.toFixed(0)} (${pt.count} tx)`}</title>
          </circle>
        ))}
        {last && (
          <text
            x={Math.min(width - 40, last.x)}
            y={Math.max(12, last.y - 10)}
            textAnchor="end"
            className="fill-ink text-[10px] font-bold"
          >
            INR {last.amount.toFixed(0)}
          </text>
        )}
      </svg>
      <div className="mt-1 flex items-center justify-between text-[11px] font-semibold text-ink-muted">
        <span>{safePoints[0]?.label}</span>
        <span>{safePoints[Math.floor(safePoints.length / 2)]?.label}</span>
        <span>{safePoints[safePoints.length - 1]?.label}</span>
      </div>
    </div>
  );
}
