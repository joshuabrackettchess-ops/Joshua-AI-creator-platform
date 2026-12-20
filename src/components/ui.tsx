import type { ButtonHTMLAttributes, ReactNode } from "react";

export function PageHeader({
  title,
  description,
  action,
  eyebrow,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-[28px] font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--muted)]">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={`card p-5 ${className}`}>{children}</section>;
}

export function EmptyState({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-[10px] border border-dashed border-[var(--line)] bg-[var(--panel-2)] px-4 py-10 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-[var(--muted)]">{body}</p>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-[var(--foreground)]">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-[var(--muted)]">{hint}</span> : null}
    </label>
  );
}

export const inputClass = "field-control";

export function PrimaryButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props} className={`btn btn-primary ${className}`}>
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props} className={`btn btn-secondary ${className}`}>
      {children}
    </button>
  );
}

export function DangerButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props} className={`btn btn-danger ${className}`}>
      {children}
    </button>
  );
}

export function Banner({
  tone,
  children,
}: {
  tone: "error" | "ok" | "info";
  children: ReactNode;
}) {
  const styles =
    tone === "error"
      ? "border-[var(--danger)]/20 bg-[var(--danger-bg)] text-[var(--danger)]"
      : tone === "ok"
        ? "border-[var(--success)]/20 bg-[var(--success-bg)] text-[var(--success)]"
        : "border-[var(--line)] bg-[var(--accent-soft)] text-[var(--foreground)]";
  return (
    <div className={`mb-4 rounded-[10px] border px-3 py-2 text-sm ${styles}`}>
      {children}
    </div>
  );
}

const STATUS_TONES: Record<string, string> = {
  completed: "bg-[var(--success-bg)] text-[var(--success)]",
  delivered: "bg-[var(--success-bg)] text-[var(--success)]",
  paid: "bg-[var(--success-bg)] text-[var(--success)]",
  received: "bg-[var(--success-bg)] text-[var(--success)]",
  ready: "bg-[var(--accent-soft)] text-[var(--accent)]",
  processing: "bg-[var(--accent-soft)] text-[var(--accent)]",
  pending: "bg-[var(--warn-bg)] text-[var(--warn)]",
  unpaid: "bg-[var(--warn-bg)] text-[var(--warn)]",
  new: "bg-[var(--accent-soft)] text-[var(--accent)]",
  cancelled: "bg-[var(--danger-bg)] text-[var(--danger)]",
  refunded: "bg-[var(--danger-bg)] text-[var(--danger)]",
  overdue: "bg-[var(--danger-bg)] text-[var(--danger)]",
  "low stock": "bg-[var(--warn-bg)] text-[var(--warn)]",
};

export function StatusBadge({ value }: { value: string }) {
  const key = value.toLowerCase();
  return (
    <span className={`status-pill ${STATUS_TONES[key] ?? "bg-[var(--panel-2)] text-[var(--muted)]"}`}>
      {value}
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  delta,
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  delta?: number | null;
  icon?: ReactNode;
}) {
  const positive = (delta ?? 0) >= 0;
  return (
    <article className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-[var(--muted)]">{label}</p>
        {icon ? (
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-3 text-[26px] font-semibold tracking-tight">{value}</p>
      <div className="mt-2 flex items-center gap-2 text-xs">
        {delta == null ? (
          <span className="text-[var(--muted)]">{hint ?? "Current period"}</span>
        ) : (
          <>
            <span className={positive ? "text-[var(--success)]" : "text-[var(--danger)]"}>
              {positive ? "+" : ""}
              {delta.toFixed(1)}%
            </span>
            <span className="text-[var(--muted)]">vs previous period</span>
          </>
        )}
      </div>
    </article>
  );
}
