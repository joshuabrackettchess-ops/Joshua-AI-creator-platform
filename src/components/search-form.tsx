export function SearchForm({
  defaultValue = "",
  autoFocus = false,
}: {
  defaultValue?: string;
  autoFocus?: boolean;
}) {
  return (
    <form className="search-form" action="/search" role="search">
      <label className="sr-only" htmlFor="site-search">
        Search games
      </label>
      <input
        id="site-search"
        name="q"
        type="search"
        placeholder="Search lantern games"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        autoComplete="off"
      />
      <button className="primary-btn" type="submit">
        Search
      </button>
    </form>
  );
}
