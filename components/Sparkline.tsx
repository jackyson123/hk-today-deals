export function Sparkline({
  values,
  width = 76,
  height = 26,
  className = '',
}: {
  values: (number | null)[];
  width?: number;
  height?: number;
  className?: string;
}) {
  const points = values.filter((v): v is number => v != null);
  if (points.length < 2) return null;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const padding = 3;
  const usableW = width - padding * 2;
  const usableH = height - padding * 2;

  const coords = values.map((value, index) => {
    if (value == null) return null;
    const x = padding + (index / Math.max(1, values.length - 1)) * usableW;
    const y = padding + (1 - (value - min) / span) * usableH;
    return { x, y };
  });

  const path = coords
    .filter((c): c is { x: number; y: number } => c != null)
    .map((c, index) => `${index === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');

  const last = [...coords].reverse().find((c): c is { x: number; y: number } => c != null);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      aria-hidden="true"
    >
      <path d={path} fill="none" stroke="#1F8F64" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      {last && <circle cx={last.x} cy={last.y} r="2.4" fill="#0E6142" />}
    </svg>
  );
}
