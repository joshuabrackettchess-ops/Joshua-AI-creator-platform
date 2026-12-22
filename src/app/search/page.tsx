import { CatalogBrowser } from "@/components/catalog-browser";
import { EmptyState } from "@/components/empty-state";
import { SearchForm } from "@/components/search-form";
import { searchGames } from "@/lib/catalog";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const results = searchGames(q);

  return (
    <section className="section">
      <p className="eyebrow">Search</p>
      <h1>{q ? `Results for “${q}”` : "Find a game"}</h1>
      <div style={{ margin: "16px 0 24px" }}>
        <SearchForm defaultValue={q} autoFocus />
      </div>
      {results.length ? (
        <CatalogBrowser initial={results} />
      ) : (
        <EmptyState
          title="No lanterns matched"
          body="Try a shorter word, a tag, or browse the full arcade."
        />
      )}
    </section>
  );
}
