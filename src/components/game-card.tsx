import Image from "next/image";
import Link from "next/link";
import type { GameMeta } from "@/lib/catalog";

export function GameCard({
  game,
  size = "md",
}: {
  game: GameMeta;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <Link href={`/game/${game.id}`} className={`game-card size-${size}`}>
      <div className="game-art">
        <Image
          src={game.art}
          alt=""
          width={800}
          height={600}
          sizes="(max-width: 640px) 50vw, (max-width: 960px) 33vw, 220px"
        />
        <span className="play-fab" aria-hidden="true">
          Play
        </span>
      </div>
      <div className="game-card-body">
        <strong>{game.title}</strong>
        <p>{game.tagline}</p>
        <div className="card-meta">
          <span>{game.category}</span>
          <span>{game.tags[0]}</span>
        </div>
      </div>
    </Link>
  );
}
