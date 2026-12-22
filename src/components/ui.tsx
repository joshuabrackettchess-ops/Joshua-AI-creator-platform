import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 max-w-3xl text-sm text-[var(--muted)]">{description}</p>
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
  return (
    <section
      className={`rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-sm ${className}`}
    >
      {children}
    </section>
  );
}

export function EmptyState({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--line)] px-4 py-10 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-[var(--muted)]">{body}</p>
    </div>
  );
}

export function Banner({
  tone,
  children,
}: {
  tone: "error" | "ok" | "info" | "warn";
  children: ReactNode;
}) {
  const styles =
    tone === "error"
      ? "border-rose-500/40 bg-rose-950/40 text-rose-100"
      : tone === "ok"
        ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-100"
        : tone === "warn"
          ? "border-amber-500/40 bg-[var(--warn-bg)] text-amber-100"
          : "border-[var(--line)] bg-[var(--panel-2)] text-[var(--foreground)]";
  return (
    <div className={`mb-4 rounded-xl border px-3 py-2 text-sm ${styles}`}>
      {children}
    </div>
  );
}

export function Disclaimer() {
  return (
    <Banner tone="warn">
      Research estimates only. Probabilities describe how similar past setups
      resolved, with uncertainty. Past patterns do not guarantee future results.
      This is not financial advice.
    </Banner>
  );
}
