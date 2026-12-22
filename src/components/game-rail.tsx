import { GameCard } from "@/components/game-card";
import type { GameMeta } from "@/lib/catalog";

export function GameRail({ games }: { games: GameMeta[] }) {
  return (
    <div className="game-rail">
      {games.map((game) => (
        <GameCard key={game.id} game={game} size="lg" />
      ))}
    </div>
  );
}
