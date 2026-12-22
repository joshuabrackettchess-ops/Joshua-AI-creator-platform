import { pctPoints } from "@/lib/format";
import type { ClassEstimate } from "@/lib/research";

export function ProbabilityBars({
  estimates,
}: {
  estimates: ClassEstimate[];
}) {
  return (
    <div className="space-y-4">
      {estimates.map((estimate) => {
        const tone =
          estimate.key === "up"
            ? "bg-[var(--up)]"
            : estimate.key === "down"
              ? "bg-[var(--down)]"
              : "bg-slate-400";
        return (
          <div key={estimate.key}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">{estimate.label}</span>
              <span>
                {pctPoints(estimate.probability)}{" "}
                <span className="text-[var(--muted)]">
                  · 95% interval {pctPoints(estimate.interval.low)}–
                  {pctPoints(estimate.interval.high)} · {estimate.count} windows
                </span>
              </span>
            </div>
            <div className="relative h-3 overflow-hidden rounded-full bg-[var(--panel-2)]">
              <div
                className={`h-full ${tone}`}
                style={{ width: `${Math.max(estimate.probability * 100, 1)}%` }}
              />
              <div
                className="absolute top-0 h-full border-x border-white/50"
                style={{
                  left: `${estimate.interval.low * 100}%`,
                  width: `${Math.max(
                    (estimate.interval.high - estimate.interval.low) * 100,
                    0.8,
                  )}%`,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
