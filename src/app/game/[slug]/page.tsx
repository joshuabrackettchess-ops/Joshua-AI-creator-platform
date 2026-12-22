import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GameGrid } from "@/components/game-grid";
import { GamePlayer } from "@/components/game-player";
import { games, getGame, relatedGames } from "@/lib/catalog";

export function generateStaticParams() {
  return games.map((game) => ({ slug: game.id }));
}

export default async function GamePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) notFound();
  const related = relatedGames(game.id, 5);

  return (
    <>
      <section className="detail-hero">
        <Image src={game.art} alt="" width={800} height={600} priority />
        <div className="detail-hero-copy">
          <p className="eyebrow">{game.category}</p>
          <h1>{game.title}</h1>
          <p className="muted">{game.tagline}</p>
        </div>
      </section>

      <section className="detail-layout cabinet-page">
        <GamePlayer gameId={game.id} title={game.title} />
        <aside className="panel side-panel cabinet-side">
          <h2>How to play</h2>
          <ul className="howto">
            {game.howTo.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
          <h3 style={{ marginTop: 18 }}>About</h3>
          <p className="muted">{game.description}</p>
          <h3>Controls</h3>
          <ul>
            {game.controls.map((control) => (
              <li key={control.keys}>
                <strong>{control.keys}</strong> — {control.action}
              </li>
            ))}
          </ul>
          <p className="muted">{game.touch}</p>
          <div className="chip-row" style={{ marginTop: 16 }}>
            {game.tags.map((tag) => (
              <Link key={tag} className="chip" href={`/search?q=${encodeURIComponent(tag)}`}>
                {tag}
              </Link>
            ))}
          </div>
        </aside>
      </section>
      <section className="section">
        <div className="section-head">
          <h2>Related games</h2>
        </div>
        <GameGrid games={related} />
      </section>
    </>
  );
}
