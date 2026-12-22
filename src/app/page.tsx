import Image from "next/image";
import Link from "next/link";
import { CatalogBrowser } from "@/components/catalog-browser";
import { GameRail } from "@/components/game-rail";
import { RecentRow } from "@/components/recent-row";
import { categories, featuredGames, games, gamesInCategory, popularGames } from "@/lib/catalog";

export default function HomePage() {
  const featured = featuredGames();
  const hero = featured[0] ?? games[0];
  const popular = popularGames().slice(0, 8);

  return (
    <>
      <section className="hero-stage">
        <Image
          src="/art/hero.jpg"
          alt="A lantern-lit path through the night arcade"
          width={1600}
          height={900}
          priority
        />
        <div className="hero-copy">
          <p className="eyebrow">Lantern Arcade</p>
          <h1>Play after dark.</h1>
          <p className="muted">
            Original browser games with real controls, high scores, and a shelf that remembers you.
          </p>
          <div className="hero-actions">
            <Link className="primary-btn" href={`/game/${hero.id}`}>
              Play {hero.title}
            </Link>
            <Link className="ghost-btn" href="/catalog">
              Browse catalog
            </Link>
          </div>
        </div>
      </section>

      <RecentRow />

      <section className="section">
        <div className="section-head">
          <h2>Featured tonight</h2>
        </div>
        <GameRail games={featured} />
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Most played</h2>
        </div>
        <GameRail games={popular} />
      </section>

      {categories.map((category) => (
        <section className="section" key={category.id}>
          <div className="section-head">
            <h2>{category.title}</h2>
            <Link className="muted" href={`/category/${category.id}`}>
              See all
            </Link>
          </div>
          <GameRail games={gamesInCategory(category.id)} />
        </section>
      ))}

      <section className="section">
        <div className="section-head">
          <h2>Full catalog</h2>
          <span className="muted">{games.length} titles</span>
        </div>
        <CatalogBrowser />
      </section>
    </>
  );
}
