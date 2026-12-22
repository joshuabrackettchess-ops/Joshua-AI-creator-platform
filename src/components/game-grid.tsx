import { GameCard } from "@/components/game-card";
import type { GameMeta } from "@/lib/catalog";

export function GameGrid({
  games,
  dense = false,
}: {
  games: GameMeta[];
  dense?: boolean;
}) {
  return (
    <div className={`game-grid${dense ? " dense" : ""}`}>
      {games.map((game) => (
        <GameCard key={game.id} game={game} />
      ))}
    </div>
  );
}
