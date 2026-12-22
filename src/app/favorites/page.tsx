"use client";

import { EmptyState } from "@/components/empty-state";
import { GameGrid } from "@/components/game-grid";
import { useLibrary } from "@/components/library-provider";
import { getGame } from "@/lib/catalog";

export default function FavoritesPage() {
  const { ready, favorites } = useLibrary();
  const games = favorites.map(getGame).filter(Boolean);

  return (
    <section className="section">
      <p className="eyebrow">Library</p>
      <h1>Favorites</h1>
      {!ready ? <p className="muted">Opening your shelf…</p> : null}
      {ready && !games.length ? (
        <EmptyState
          title="No favorites yet"
          body="Open a game and tap Favorite to keep it on this shelf."
        />
      ) : null}
      {games.length ? (
        <div style={{ marginTop: 20 }}>
          <GameGrid games={games as NonNullable<(typeof games)[number]>[]} />
        </div>
      ) : null}
    </section>
  );
}
