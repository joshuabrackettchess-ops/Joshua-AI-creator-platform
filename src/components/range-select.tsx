"use client";

export function RangeSelect({ value }: { value: number }) {
  return (
    <form method="get">
      <select
        className="field-control"
        name="range"
        defaultValue={String(value)}
        aria-label="Date range"
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        <option value="7">Last 7 days</option>
        <option value="14">Last 14 days</option>
        <option value="30">Last 30 days</option>
        <option value="90">Last 90 days</option>
        <option value="365">This year</option>
      </select>
    </form>
  );
}
