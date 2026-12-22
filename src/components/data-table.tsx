"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { StatusBadge } from "./ui";

export type TableColumn = {
  key: string;
  label: string;
  align?: "left" | "right";
};

export type TableRow = {
  id: string;
  href?: string;
  search: string;
  status?: string;
  cells: Record<string, string>;
  sort?: Record<string, string>;
};

export function DataTable({
  columns,
  rows,
  filters,
  exportName,
  emptyTitle,
  emptyBody,
  defaultSortDir = "asc",
  defaultSortKey,
}: {
  columns: TableColumn[];
  rows: TableRow[];
  filters?: Array<{ value: string; label: string }>;
  exportName: string;
  emptyTitle: string;
  emptyBody: string;
  defaultSortDir?: "asc" | "desc";
  defaultSortKey?: string;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [sortKey, setSortKey] = useState(defaultSortKey ?? columns[0]?.key ?? "id");
  const [sortDir, setSortDir] = useState<"asc" | "desc">(defaultSortDir);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const pageSize = 25;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const next = rows.filter((row) => {
      if (needle && !row.search.toLowerCase().includes(needle)) return false;
      if (status !== "all" && (row.status ?? "").toLowerCase() !== status) return false;
      return true;
    });
    next.sort((a, b) => {
      const left = a.sort?.[sortKey] ?? a.cells[sortKey] ?? "";
      const right = b.sort?.[sortKey] ?? b.cells[sortKey] ?? "";
      const leftNum = Number(String(left).replace(/[^0-9.-]/g, ""));
      const rightNum = Number(String(right).replace(/[^0-9.-]/g, ""));
      const numeric =
        Number.isFinite(leftNum) &&
        Number.isFinite(rightNum) &&
        /^[$0-9,.\s-]+$/.test(left) &&
        /^[$0-9,.\s-]+$/.test(right);
      const result = numeric ? leftNum - rightNum : left.localeCompare(right);
      return sortDir === "asc" ? result : -result;
    });
    return next;
  }, [query, rows, sortDir, sortKey, status]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);
  const allVisibleSelected = visible.length > 0 && visible.every((row) => selected.includes(row.id));
  const titleColumn = columns[0];
  const figureColumn = [...columns].reverse().find((column) => column.align === "right");

  function exportRows(onlySelected: boolean) {
    const source = onlySelected ? filtered.filter((row) => selected.includes(row.id)) : filtered;
    const header = columns.map((column) => column.label).join(",");
    const body = source
      .map((row) =>
        columns
          .map((column) => `"${String(row.cells[column.key] ?? "").replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${exportName}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="ledger-toolbar">
        <label className="min-w-[220px] flex-1 text-sm">
          <span className="mb-1.5 block text-[var(--muted)]">Find</span>
          <input
            className="field-control"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Name, number, or status"
          />
        </label>
        {filters ? (
          <label className="text-sm">
            <span className="mb-1.5 block text-[var(--muted)]">Show</span>
            <select
              className="field-control"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">All</option>
              {filters.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="text-sm">
          <span className="mb-1.5 block text-[var(--muted)]">Sort</span>
          <select
            className="field-control"
            value={sortKey}
            onChange={(event) => {
              setSortKey(event.target.value);
              setPage(1);
            }}
          >
            {columns.map((column) => (
              <option key={column.key} value={column.key}>
                {column.label}
              </option>
            ))}
          </select>
        </label>
        <button
          className="btn btn-secondary"
          type="button"
          onClick={() => setSortDir((value) => (value === "asc" ? "desc" : "asc"))}
        >
          {sortDir === "asc" ? "Ascending" : "Descending"}
        </button>
        <button className="btn btn-secondary" type="button" onClick={() => exportRows(false)}>
          Export
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={selected.length === 0}
          onClick={() => exportRows(true)}
        >
          Export selected
        </button>
      </div>
      {filtered.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-[var(--line)] bg-[var(--panel-2)] px-4 py-10 text-center">
          <p className="font-serif text-2xl">{emptyTitle}</p>
          <p className="mt-1 text-sm text-[var(--muted)]">{emptyBody}</p>
        </div>
      ) : (
        <>
          <div className="ledger-select">
            <label className="flex items-center gap-2 text-sm text-[var(--muted)]">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={() => {
                  if (allVisibleSelected) {
                    setSelected((currentSelected) =>
                      currentSelected.filter((id) => !visible.some((row) => row.id === id)),
                    );
                  } else {
                    setSelected((currentSelected) => [
                      ...new Set([...currentSelected, ...visible.map((row) => row.id)]),
                    ]);
                  }
                }}
              />
              Select this page
            </label>
          </div>
          <ul className="ledger-list">
            {visible.map((row) => {
              const title = titleColumn ? row.cells[titleColumn.key] : row.id;
              const meta = columns
                .filter((column) => column.key !== titleColumn?.key && column.key !== figureColumn?.key && column.key !== "status")
                .map((column) => row.cells[column.key])
                .filter(Boolean)
                .join(" · ");
              return (
                <li key={row.id} className="ledger-row">
                  <input
                    type="checkbox"
                    checked={selected.includes(row.id)}
                    onChange={() =>
                      setSelected((currentSelected) =>
                        currentSelected.includes(row.id)
                          ? currentSelected.filter((id) => id !== row.id)
                          : [...currentSelected, row.id],
                      )
                    }
                    aria-label={`Select ${title}`}
                  />
                  <div className="min-w-0">
                    {row.href ? (
                      <Link href={row.href} className="ledger-title">
                        {title}
                      </Link>
                    ) : (
                      <p className="ledger-title">{title}</p>
                    )}
                    {meta ? <p className="ledger-meta">{meta}</p> : null}
                  </div>
                  <div className="ledger-side">
                    {row.status ? <StatusBadge value={row.status} /> : null}
                    {figureColumn ? <p className="ledger-figure">{row.cells[figureColumn.key]}</p> : null}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--muted)]">
            <p>
              {selected.length} selected · {filtered.length} records
            </p>
            <div className="flex items-center gap-2">
              <button
                className="btn btn-secondary"
                type="button"
                disabled={current <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                Previous
              </button>
              <span>
                Page {current} of {pageCount}
              </span>
              <button
                className="btn btn-secondary"
                type="button"
                disabled={current >= pageCount}
                onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
