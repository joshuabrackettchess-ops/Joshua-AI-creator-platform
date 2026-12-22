"use client";

import { useMemo, useState } from "react";
import { money, whenDate } from "@/lib/format";

type Point = { t: number; close: number };

const RANGES = [
  { id: "1m", label: "1M", days: 31 },
  { id: "3m", label: "3M", days: 93 },
  { id: "1y", label: "1Y", days: 366 },
  { id: "5y", label: "5Y", days: 365 * 5 + 2 },
] as const;

export function PriceChart({ points }: { points: Point[] }) {
  const [range, setRange] = useState<(typeof RANGES)[number]["id"]>("1y");
  const [hover, setHover] = useState<number | null>(null);

  const visible = useMemo(() => {
    if (points.length === 0) return [];
    const days = RANGES.find((item) => item.id === range)?.days ?? 366;
    const cutoff = points[points.length - 1].t - days * 86400;
    const sliced = points.filter((point) => point.t >= cutoff);
    return sliced.length >= 2 ? sliced : points;
  }, [points, range]);

  if (visible.length < 2) {
    return (
      <p className="text-sm text-[var(--muted)]">
        Not enough chart history to draw a price series.
      </p>
    );
  }

  const width = 760;
  const height = 280;
  const pad = { l: 16, r: 16, t: 16, b: 28 };
  const min = Math.min(...visible.map((point) => point.close));
  const max = Math.max(...visible.map((point) => point.close));
  const span = max - min || 1;
  const coords = visible.map((point, index) => {
    const x =
      pad.l + (index / (visible.length - 1)) * (width - pad.l - pad.r);
    const y =
      pad.t + (1 - (point.close - min) / span) * (height - pad.t - pad.b);
    return { ...point, x, y };
  });
  const line = coords.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `${pad.l},${height - pad.b} ${line} ${width - pad.r},${height - pad.b}`;
  const active = hover != null ? coords[hover] : coords[coords.length - 1];
  const up = visible[visible.length - 1].close >= visible[0].close;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-[var(--muted)]">
            {whenDate(active.t)} · {money(active.close)}
          </p>
        </div>
        <div className="flex gap-1">
          {RANGES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRange(item.id)}
              className={`rounded-md px-2 py-1 text-xs ${
                range === item.id
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border border-[var(--line)] text-[var(--muted)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="Price chart"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / rect.width) * width;
          let nearest = 0;
          let best = Infinity;
          coords.forEach((point, index) => {
            const dist = Math.abs(point.x - x);
            if (dist < best) {
              best = dist;
              nearest = index;
            }
          });
          setHover(nearest);
        }}
      >
        <polygon
          points={area}
          fill={up ? "rgba(52,211,153,0.12)" : "rgba(251,113,133,0.12)"}
        />
        <polyline
          fill="none"
          stroke={up ? "#34d399" : "#fb7185"}
          strokeWidth="2.2"
          points={line}
        />
        <circle cx={active.x} cy={active.y} r="4" fill="#e8eef6" />
        <text x={pad.l} y={height - 8} fill="#93a4b8" fontSize="11">
          {whenDate(visible[0].t)}
        </text>
        <text
          x={width - pad.r}
          y={height - 8}
          fill="#93a4b8"
          fontSize="11"
          textAnchor="end"
        >
          {whenDate(visible[visible.length - 1].t)}
        </text>
      </svg>
    </div>
  );
}
