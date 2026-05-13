'use client';

interface SparklineProps {
  values: number[];
  color?: string;
  height?: number;
  width?: number;
  label?: string;
}

export function Sparkline({ values, color = '#818cf8', height = 32, width = 120, label }: SparklineProps) {
  const points = values.length > 1
    ? values.map((value, index) => {
        const x = (index / (values.length - 1)) * width;
        const min = Math.min(...values);
        const max = Math.max(...values);
        const range = Math.max(1, max - min);
        const y = height - ((value - min) / range) * height;
        return `${x},${y}`;
      }).join(' ')
    : '';

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label || 'Trend sparkline'} className="overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}
