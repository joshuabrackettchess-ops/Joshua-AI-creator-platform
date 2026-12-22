"use client";

import { useMemo, useState } from "react";
import { GameGrid } from "@/components/game-grid";
import {
  allTags,
  games,
  sortGames,
  type GameMeta,
  type SortId,
} from "@/lib/catalog";

export function CatalogBrowser({
  initial = games,
}: {
  initial?: GameMeta[];
}) {
  const [tag, setTag] = useState<string | null>(null);
  const [sort, setSort] = useState<SortId>("popular");
  const tags = allTags();

  const visible = useMemo(() => {
    const filtered = tag ? initial.filter((game) => game.tags.includes(tag)) : initial;
    return sortGames(filtered, sort);
  }, [initial, tag, sort]);

  return (
    <>
      <div className="toolbar-row" style={{ marginBottom: 16 }}>
        <label className="sr-only" htmlFor="catalog-sort">
          Sort games
        </label>
        <select
          id="catalog-sort"
          className="sort-select"
          value={sort}
          onChange={(event) => setSort(event.target.value as SortId)}
        >
          <option value="popular">Most played</option>
          <option value="featured">Featured first</option>
          <option value="az">A to Z</option>
        </select>
        <button
          type="button"
          className={`chip${tag === null ? " active" : ""}`}
          onClick={() => setTag(null)}
        >
          All tags
        </button>
        {tags.map((item) => (
          <button
            key={item}
            type="button"
            className={`chip${tag === item ? " active" : ""}`}
            aria-pressed={tag === item}
            onClick={() => setTag(item)}
          >
            {item}
          </button>
        ))}
      </div>
      {visible.length ? (
        <GameGrid games={visible} dense />
      ) : (
        <p className="muted">No games match that tag.</p>
      )}
    </>
  );
}
