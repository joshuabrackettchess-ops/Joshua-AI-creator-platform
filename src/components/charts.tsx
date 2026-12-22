"use client";

import { useMemo, useState } from "react";

export type ChartPoint = {
  label: string;
  value: number;
  incomplete?: boolean;
};

function compactMoney(value: number) {
  if (value >= 1000) return `$${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  return `$${Math.round(value)}`;
}

export function TrendChart({
  title,
  points,
  format = "number",
  caption,
}: {
  title: string;
  points: ChartPoint[];
  format?: "number" | "money";
  caption?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((point) => point.value));
  const width = 720;
  const height = 240;
  const padX = 44;
  const padY = 18;
  const allZero = points.length > 0 && points.every((point) => point.value === 0);

  const coords = useMemo(() => {
    if (points.length === 0) return [];
    return points.map((point, index) => {
      const x = padX + (index * (width - padX - 16)) / Math.max(1, points.length - 1);
      const y = height - 28 - (point.value / max) * (height - 28 - padY);
      return { ...point, x, y };
    });
  }, [max, points]);

  const solid = coords.filter((point, index) => !point.incomplete || index === 0);
  const path = solid.map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`).join(" ");
  const lastComplete = [...coords].reverse().find((point) => !point.incomplete) ?? coords[0];
  const today = coords.find((point) => point.incomplete);
  const area = solid.length
    ? `${path} L${solid[solid.length - 1].x} ${height - 28} L${solid[0].x} ${height - 28} Z`
    : "";

  function display(value: number) {
    if (format === "money") {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
    }
    return String(value);
  }

  const ticks = [0, 0.5, 1].map((part) => ({
    value: max * part,
    y: height - 28 - part * (height - 28 - padY),
  }));

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-serif text-2xl">{title}</h2>
        <p className="text-[13px] text-[var(--muted)]">
          {active != null && coords[active]
            ? `${coords[active].label}: ${display(coords[active].value)}${coords[active].incomplete ? " so far" : ""}`
            : caption ?? "This period"}
        </p>
      </div>
      {points.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No sales in this period.</p>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${width} ${height}`} className="h-72 w-full" role="img" aria-label={title}>
            {ticks.map((tick) => (
              <g key={tick.y}>
                <line x1={padX} x2={width - 12} y1={tick.y} y2={tick.y} stroke="var(--line)" />
                <text x={0} y={tick.y + 4} fill="var(--muted)" fontSize="11">
                  {format === "money" ? compactMoney(tick.value) : Math.round(tick.value)}
                </text>
              </g>
            ))}
            <path d={area} fill="color-mix(in srgb, var(--accent) 10%, transparent)" />
            <path d={path} fill="none" stroke="var(--accent)" strokeWidth="1.8" />
            {today && lastComplete ? (
              <path
                d={`M${lastComplete.x} ${lastComplete.y} L${today.x} ${today.y}`}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1.8"
                strokeDasharray="4 4"
              />
            ) : null}
            {coords.map((point, index) => (
              <g key={`${point.label}-${index}`}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={3}
                  fill="var(--panel)"
                  stroke="var(--accent)"
                  strokeWidth="1.6"
                />
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={10}
                  fill="transparent"
                  onMouseEnter={() => setActive(index)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(index)}
                  tabIndex={0}
                />
              </g>
            ))}
            {active != null && coords[active] ? (
              <circle
                cx={coords[active].x}
                cy={coords[active].y}
                r={4}
                fill="var(--panel)"
                stroke="var(--accent)"
                strokeWidth="2"
              />
            ) : null}
          </svg>
          {allZero ? (
            <p className="absolute inset-0 grid place-items-center text-sm text-[var(--muted)]">No sales in this period.</p>
          ) : null}
        </div>
      )}
      <div className="mt-1 flex justify-between text-[11px] text-[var(--muted)]">
        <span>{points[0]?.label}</span>
        <span>{points[Math.floor((points.length - 1) / 2)]?.label}</span>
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
  const max = Math.max(1, ...points.map((point) => point.value));
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-serif text-2xl">{title}</h2>
        <p className="text-[13px] text-[var(--muted)]">Units sold</p>
      </div>
      {points.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">Product sales appear after the first completed order.</p>
      ) : (
        <ul className="space-y-3">
          {points.map((point) => (
            <li key={point.label}>
              <div className="mb-1 flex items-center justify-between gap-3 text-[13px]">
                <span className="truncate">{point.label}</span>
                <span className="tabular text-[var(--muted)]">{point.value}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[var(--panel-2)]">
                <div
                  className="h-full rounded-full bg-[var(--primary)]"
                  style={{ width: `${Math.max(6, (point.value / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
