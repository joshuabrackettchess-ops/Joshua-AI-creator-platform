import type { ReactNode } from "react";

export function SearchForm({
  placeholder,
  defaultValue,
  extra,
}: {
  placeholder: string;
  defaultValue?: string;
  extra?: ReactNode;
}) {
  return (
    <form className="mb-4 flex flex-wrap items-end gap-2" method="get">
      <label className="min-w-[220px] flex-1 text-sm">
        <span className="mb-1 block text-[var(--muted)]">Search</span>
        <input
          className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
          name="q"
          defaultValue={defaultValue}
          placeholder={placeholder}
        />
      </label>
      {extra}
      <button className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
        Apply
      </button>
    </form>
  );
}
