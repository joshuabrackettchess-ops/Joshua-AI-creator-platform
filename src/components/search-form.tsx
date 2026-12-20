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
        <span className="mb-1.5 block font-medium">Search</span>
        <input
          className="field-control"
          name="q"
          defaultValue={defaultValue}
          placeholder={placeholder}
        />
      </label>
      {extra}
      <button className="btn btn-secondary" type="submit">
        Apply
      </button>
    </form>
  );
}
