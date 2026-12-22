"use client";

import { EmptyState } from "@/components/empty-state";
import { GameGrid } from "@/components/game-grid";
import { useLibrary } from "@/components/library-provider";
import { getGame } from "@/lib/catalog";

export default function RecentPage() {
  const { ready, recent } = useLibrary();
  const games = recent.map(getGame).filter(Boolean);

  return (
    <section className="section">
      <p className="eyebrow">Library</p>
      <h1>Recently played</h1>
      {!ready ? <p className="muted">Gathering your last games…</p> : null}
      {ready && !games.length ? (
        <EmptyState
          title="Nothing played yet"
          body="Start any game and it will appear here on this device."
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
