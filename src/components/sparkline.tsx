export function Sparkline({
  values,
  positive,
}: {
  values: number[];
  positive: boolean | null;
}) {
  if (values.length < 2) {
    return <span className="text-xs text-[var(--muted)]">No chart</span>;
  }
  const width = 112;
  const height = 32;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - ((value - min) / span) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const stroke =
    positive == null ? "#93a4b8" : positive ? "#34d399" : "#fb7185";
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-8 w-28"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.8"
        points={points}
      />
    </svg>
  );
}
