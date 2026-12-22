"use client";

import { GameRail } from "@/components/game-rail";
import { useLibrary } from "@/components/library-provider";
import { getGame } from "@/lib/catalog";

export function RecentRow() {
  const { ready, recent } = useLibrary();
  const games = recent.map(getGame).filter((game) => Boolean(game));

  if (!ready) {
    return (
      <section className="section">
        <div className="section-head">
          <h2>Recently played</h2>
        </div>
        <p className="muted">Looking for your last lanterns…</p>
      </section>
    );
  }

  if (!games.length) {
    return (
      <section className="section">
        <div className="section-head">
          <h2>Recently played</h2>
        </div>
        <p className="muted">Play a game and it will wait here for your return.</p>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="section-head">
        <h2>Recently played</h2>
      </div>
      <GameRail games={games as NonNullable<(typeof games)[number]>[]} />
    </section>
  );
}
