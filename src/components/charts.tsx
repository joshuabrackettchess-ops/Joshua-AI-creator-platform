"use client";

import { useMemo, useState } from "react";

export type ChartPoint = {
  label: string;
  value: number;
};

export function TrendChart({
  title,
  points,
  format = "number",
}: {
  title: string;
  points: ChartPoint[];
  format?: "number" | "money";
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((point) => point.value));
  const width = 640;
  const height = 220;
  const pad = 28;

  const coords = useMemo(() => {
    if (points.length === 0) return [];
    return points.map((point, index) => {
      const x = pad + (index * (width - pad * 2)) / Math.max(1, points.length - 1);
      const y = height - pad - (point.value / max) * (height - pad * 2);
      return { ...point, x, y };
    });
  }, [max, points]);

  const path = coords.map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`).join(" ");
  const area = coords.length
    ? `${path} L${coords[coords.length - 1].x} ${height - pad} L${coords[0].x} ${height - pad} Z`
    : "";

  function display(value: number) {
    if (format === "money") {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
    }
    return String(value);
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-medium">{title}</h2>
        {active != null && coords[active] ? (
          <p className="text-sm text-[var(--muted)]">
            {coords[active].label}: {display(coords[active].value)}
          </p>
        ) : (
          <p className="text-sm text-[var(--muted)]">Selected period</p>
        )}
      </div>
      {points.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No data for this range.</p>
      ) : (
        <svg viewBox={`0 0 ${width} ${height}`} className="h-56 w-full" role="img" aria-label={title}>
          <path d={area} fill="color-mix(in srgb, var(--accent) 14%, transparent)" />
          <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.4" />
          {coords.map((point, index) => (
            <circle
              key={point.label}
              cx={point.x}
              cy={point.y}
              r={active === index ? 5 : 3.5}
              fill="var(--panel)"
              stroke="var(--accent)"
              strokeWidth="2"
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
            />
          ))}
        </svg>
      )}
      <div className="mt-1 flex justify-between text-[11px] text-[var(--muted)]">
        <span>{points[0]?.label}</span>
        <span>{points[points.length - 1]?.label}</span>
      </div>
    </div>
  );
}

export function BarChart({
  title,
  points,
}: {
  title: string;
  points: ChartPoint[];
}) {
  const [active, setActive] = useState<string | null>(null);
  const max = Math.max(1, ...points.map((point) => point.value));
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-medium">{title}</h2>
        <p className="text-sm text-[var(--muted)]">
          {active ? `${active}` : "Hover a bar for details"}
        </p>
      </div>
      <div className="flex h-48 min-w-0 items-end gap-2 overflow-hidden">
        {points.map((point) => (
          <button
            key={point.label}
            type="button"
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
            onMouseEnter={() => setActive(`${point.label}: ${point.value}`)}
            onMouseLeave={() => setActive(null)}
          >
            <span
              className="w-full rounded-t-md bg-[var(--accent)]"
              style={{ height: `${Math.max(6, (point.value / max) * 100)}%` }}
            />
            <span className="max-w-full truncate text-[10px] text-[var(--muted)]">{point.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
